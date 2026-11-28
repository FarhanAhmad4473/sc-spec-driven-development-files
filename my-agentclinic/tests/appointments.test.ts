import { describe, expect, it } from 'vitest'
import { parseAppointmentForm } from '../src/appointmentForm.js'
import { formatClinicTime } from '../src/clinicTime.js'
import { getDb, listUpcomingAppointments } from '../src/db/index.js'
import { SEED_APPOINTMENTS } from '../src/db/seed.js'
import { agentByName, between, count, html, NOW, post, therapyByName, useFreshClinic } from './support/helpers.js'

useFreshClinic()

const appointmentCount = () => count('SELECT COUNT(*) AS n FROM appointments')
const appointmentsSection = (body: string) => between(body, 'id="appointments-heading"', 'id="book-heading"')

const TOMORROW_3PM = '2026-12-02T15:00'

const book = (agentId: number, fields: Record<string, string>) => post(`/agents/${agentId}/appointments`, fields)

describe('booking form', () => {
  it('posts therapyId and startsAt to /agents/:id/appointments', async () => {
    const agent = agentByName('Claudette')
    const body = await html(`/agents/${agent.id}`)
    expect(body).toContain(`action="/agents/${agent.id}/appointments"`)
    expect(body).toMatch(/<select id="therapyId" name="therapyId"/)
    expect(body).toMatch(/<input id="startsAt" name="startsAt" type="datetime-local"/)
  })

  it("recommends therapies that treat the agent's open ailments", async () => {
    const agent = agentByName('Claudette')
    const body = await html(`/agents/${agent.id}`)
    const recommended = between(body, '<optgroup label="Recommended for you">', '</optgroup>')
    const others = between(body, '<optgroup label="Other therapies">', '</optgroup>')
    expect(recommended).toContain('Context Window Detox')
    // "Apology reflex" is resolved, so its therapy is not recommended.
    expect(recommended).not.toContain('Apology Abstinence Group')
    expect(others).toContain('Apology Abstinence Group')
  })

  it('lists all therapies in one group when none are recommended', async () => {
    const body = await html(`/agents/${agentByName('Ada Overtime').id}`)
    expect(body).not.toContain('Recommended for you')
    expect(body).toContain('<optgroup label="All therapies">')
  })
})

describe('POST /agents/:id/appointments', () => {
  it('books a valid appointment and shows it with a confirmation', async () => {
    const agent = agentByName('Pixel Pete')
    const therapy = therapyByName('Whitespace Mindfulness')
    const res = await book(agent.id, { therapyId: String(therapy.id), startsAt: TOMORROW_3PM })
    expect(res.status).toBe(303)
    expect(res.headers.get('location')).toBe(`/agents/${agent.id}?appointment=booked#appointments-heading`)

    const section = appointmentsSection(await html(res.headers.get('location')!))
    expect(section).toContain('Appointment booked. Your couch awaits.')
    expect(section).toContain('Whitespace Mindfulness')
    expect(section).toContain(formatClinicTime(TOMORROW_3PM))
    expect(await html('/dashboard')).toContain(`<time datetime="${TOMORROW_3PM}">`)
  })

  const cases: [string, Record<string, string>, 'therapyId' | 'startsAt'][] = [
    ['a missing therapy', { therapyId: '', startsAt: TOMORROW_3PM }, 'therapyId'],
    ['an unknown therapy', { therapyId: '9999', startsAt: TOMORROW_3PM }, 'therapyId'],
    ['a missing time', { startsAt: '' }, 'startsAt'],
    ['a malformed time', { startsAt: 'next tuesday' }, 'startsAt'],
    ['an impossible date', { startsAt: '2026-02-31T10:00' }, 'startsAt'],
    ['a time in the past', { startsAt: '2026-11-30T10:00' }, 'startsAt'],
    ['the current minute', { startsAt: '2026-12-01T09:00' }, 'startsAt'],
    ['a time more than 365 days ahead', { startsAt: '2027-12-02T10:00' }, 'startsAt'],
  ]

  for (const [name, fields, field] of cases) {
    it(`rejects ${name} with 400, an error on ${field}, kept values, and nothing saved`, async () => {
      const agent = agentByName('Pixel Pete')
      const therapyId = String(therapyByName('Digital Nap').id)
      const before = appointmentCount()
      const res = await book(agent.id, { therapyId, ...fields })
      expect(res.status).toBe(400)
      const body = await res.text()
      expect(body).toContain('<title>Error: ')
      expect(body).toContain('id="booking-error" role="alert"')
      expect(body).toMatch(new RegExp(`id="${field}"[^>]*aria-invalid="true"`))
      if (fields.startsAt) expect(body).toContain(`value="${fields.startsAt}"`)
      expect(appointmentCount()).toBe(before)
    })
  }

  it('accepts a time exactly 365 days ahead', async () => {
    const agent = agentByName('Pixel Pete')
    const res = await book(agent.id, { therapyId: String(therapyByName('Digital Nap').id), startsAt: '2027-12-01T09:00' })
    expect(res.status).toBe(303)
  })

  describe('overlapping sessions', () => {
    // Claudette's seeded Context Window Detox runs 2026-12-02 10:00–10:50; Digital Nap lasts 20 min.
    const tryBook = (startsAt: string) =>
      book(agentByName('Claudette').id, { therapyId: String(therapyByName('Digital Nap').id), startsAt })

    for (const [name, startsAt] of [
      ['the same start time', '2026-12-02T10:00'],
      ['a start during the session', '2026-12-02T10:30'],
      ['a session that runs into it', '2026-12-02T09:45'],
    ]) {
      it(`rejects ${name}`, async () => {
        const before = appointmentCount()
        const res = await tryBook(startsAt!)
        expect(res.status).toBe(400)
        expect(await res.text()).toContain('overlaps another appointment')
        expect(appointmentCount()).toBe(before)
      })
    }

    it('accepts sessions that end as it starts or start as it ends', async () => {
      expect((await tryBook('2026-12-02T09:40')).status).toBe(303)
      expect((await tryBook('2026-12-02T10:50')).status).toBe(303)
    })

    it('ignores cancelled appointments', async () => {
      const appt = listUpcomingAppointments(getDb(), { agentId: agentByName('Claudette').id })[0]!
      await post(`/appointments/${appt.id}/cancel`)
      expect((await tryBook('2026-12-02T10:00')).status).toBe(303)
    })
  })

  it('keeps the chosen therapy selected after an error', async () => {
    const agent = agentByName('Pixel Pete')
    const id = String(therapyByName('Digital Nap').id)
    const body = await (await book(agent.id, { therapyId: id, startsAt: '' })).text()
    expect(body).toContain(`<option value="${id}" selected="">`)
  })

  it('shows submitted text escaped', async () => {
    const agent = agentByName('Pixel Pete')
    const body = await (await book(agent.id, { therapyId: '1', startsAt: '<script>alert(1)</script>' })).text()
    expect(body).not.toContain('<script>alert(1)</script>')
    expect(body).toContain('value="&lt;script&gt;alert(1)&lt;/script&gt;"')
  })

  it('returns 404 for an unknown agent', async () => {
    const res = await book(9999, { therapyId: '1', startsAt: TOMORROW_3PM })
    expect(res.status).toBe(404)
  })
})

describe('POST /appointments/:id/cancel', () => {
  it('cancels the appointment and redirects to the agent page', async () => {
    const agent = agentByName('Claudette')
    const appt = listUpcomingAppointments(getDb(), { agentId: agent.id })[0]!
    const res = await post(`/appointments/${appt.id}/cancel`)
    expect(res.status).toBe(303)
    expect(res.headers.get('location')).toBe(`/agents/${agent.id}?appointment=cancelled#appointments-heading`)

    const section = appointmentsSection(await html(res.headers.get('location')!))
    expect(section).toContain('Appointment cancelled.')
    expect(section).not.toContain(`/appointments/${appt.id}/cancel`)
    expect(await html('/dashboard')).not.toContain(`<time datetime="${appt.startsAt}">`)
  })

  it('names the appointment on each Cancel button for screen readers', async () => {
    const agent = agentByName('Claudette')
    const appt = listUpcomingAppointments(getDb(), { agentId: agent.id })[0]!
    const body = await html(`/agents/${agent.id}`)
    expect(body).toContain(`aria-label="Cancel ${appt.therapyName} on ${formatClinicTime(appt.startsAt)}"`)
  })

  it('is harmless when cancelling twice', async () => {
    const appt = listUpcomingAppointments(getDb())[0]!
    expect((await post(`/appointments/${appt.id}/cancel`)).status).toBe(303)
    expect((await post(`/appointments/${appt.id}/cancel`)).status).toBe(303)
    expect(count("SELECT COUNT(*) AS n FROM appointments WHERE status = 'cancelled'")).toBe(1)
  })

  it('refuses with 409 once the session has started, and changes nothing', async () => {
    const agent = agentByName('Ada Overtime')
    const { lastInsertRowid } = getDb()
      .prepare("INSERT INTO appointments (agent_id, therapy_id, starts_at, status, booked_at) VALUES (?, 1, '2026-12-01T08:30', 'scheduled', '')")
      .run(agent.id)
    const res = await post(`/appointments/${lastInsertRowid}/cancel`)
    expect(res.status).toBe(409)
    expect(await res.text()).toContain('already started')
    expect(count("SELECT COUNT(*) AS n FROM appointments WHERE status = 'cancelled'")).toBe(0)
  })

  it('returns 404 for an unknown or non-numeric id', async () => {
    expect((await post('/appointments/9999/cancel')).status).toBe(404)
    expect((await post('/appointments/abc/cancel')).status).toBe(404)
  })
})

describe('upcoming appointments', () => {
  it('seeds the sample appointments in the days after seed time', () => {
    expect(listUpcomingAppointments(getDb())).toHaveLength(SEED_APPOINTMENTS.length)
  })

  it('includes a session in progress, marked "In session" without a Cancel button', async () => {
    const agent = agentByName('Ada Overtime')
    // Context Window Detox (50 min) from 08:30 is still running at 09:00.
    getDb()
      .prepare("INSERT INTO appointments (agent_id, therapy_id, starts_at, status, booked_at) VALUES (?, 1, '2026-12-01T08:30', 'scheduled', '')")
      .run(agent.id)
    const [first] = listUpcomingAppointments(getDb(), { agentId: agent.id })
    expect(first).toMatchObject({ startsAt: '2026-12-01T08:30', endsAt: '2026-12-01T09:20', inProgress: true })

    const section = appointmentsSection(await html(`/agents/${agent.id}`))
    const card = section.slice(0, section.indexOf('</li>'))
    expect(card).toContain('In session')
    expect(card).not.toContain('/cancel')
  })

  it('drops a session once it has ended', () => {
    const agent = agentByName('Ada Overtime')
    getDb()
      .prepare("INSERT INTO appointments (agent_id, therapy_id, starts_at, status, booked_at) VALUES (?, 1, '2026-12-01T08:00', 'scheduled', '')")
      .run(agent.id) // 08:00–08:50, over by 09:00
    expect(listUpcomingAppointments(getDb(), { agentId: agent.id }).map((a) => a.startsAt)).toEqual(['2026-12-08T16:00'])
  })

  it('shows only scheduled appointments that have not ended, soonest first', () => {
    const db = getDb()
    const agent = agentByName('Ada Overtime')
    const insert = db.prepare(
      "INSERT INTO appointments (agent_id, therapy_id, starts_at, status, booked_at) VALUES (?, 1, ?, ?, '')",
    )
    insert.run(agent.id, '2026-11-30T10:00', 'scheduled') // past
    insert.run(agent.id, '2026-12-03T10:00', 'cancelled')
    insert.run(agent.id, '2026-12-02T08:00', 'scheduled')

    const times = listUpcomingAppointments(db, { agentId: agent.id }).map((a) => a.startsAt)
    expect(times).toEqual(['2026-12-02T08:00', '2026-12-08T16:00'])
    expect(listUpcomingAppointments(db, { now: new Date(2026, 11, 2, 9, 0), agentId: agent.id }).map((a) => a.startsAt)).toEqual(['2026-12-08T16:00'])
  })
})

describe('form safety', () => {
  it("rejects posts with another site's Origin", async () => {
    const agent = agentByName('Claudette')
    expect((await post(`/agents/${agent.id}/appointments`, { therapyId: '1', startsAt: TOMORROW_3PM }, 'https://evil.example')).status).toBe(403)
    expect((await post('/appointments/1/cancel', {}, 'https://evil.example')).status).toBe(403)
  })

  it('rejects bodies over 16 KB', async () => {
    const res = await post('/appointments/1/cancel', { pad: 'x'.repeat(17 * 1024) })
    expect(res.status).toBe(413)
  })
})

describe('parseAppointmentForm', () => {
  const checks = { findTherapy: () => ({ durationMinutes: 30 }), overlapsBooking: () => false, now: NOW }

  it('checks overlap against the session end, start plus duration', () => {
    const seen: string[][] = []
    parseAppointmentForm(
      { therapyId: '2', startsAt: '2026-12-01T23:45' },
      { ...checks, overlapsBooking: (s, e) => (seen.push([s, e]), false) },
    )
    expect(seen).toEqual([['2026-12-01T23:45', '2026-12-02T00:15']])
  })

  it('accepts a valid therapy and future time', () => {
    expect(parseAppointmentForm({ therapyId: '2', startsAt: TOMORROW_3PM }, checks)).toEqual({
      ok: true,
      therapyId: 2,
      startsAt: TOMORROW_3PM,
    })
  })

  it('rejects a non-numeric therapy id', () => {
    const result = parseAppointmentForm({ therapyId: '1abc', startsAt: TOMORROW_3PM }, checks)
    expect(result.ok || result.field).toBe('therapyId')
  })
})
