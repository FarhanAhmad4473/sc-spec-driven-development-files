import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { app } from '../src/app.js'
import { formatClinicTime } from '../src/clinicTime.js'
import { DASHBOARD_APPOINTMENTS } from '../src/app.js'
import { getDb, listUpcomingAppointments } from '../src/db/index.js'
import { agentByName, between, count, escaped, html, post, therapyByName, useFreshClinic } from './support/helpers.js'

useFreshClinic()

const stat = (body: string, name: string) => Number(body.match(new RegExp(`data-stat="${name}">(\\d+)<`))?.[1])

const totals = (body: string) => ({
  agents: stat(body, 'agents'),
  openAilments: stat(body, 'open-ailments'),
  upcoming: stat(body, 'upcoming-appointments'),
})

describe('GET /dashboard', () => {
  it('returns an HTML page inside the layout, marked current in the header', async () => {
    const res = await app.request('/dashboard')
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toMatch(/^text\/html/)
    const body = await res.text()
    expect(body).toContain('<meta name="viewport" content="width=device-width, initial-scale=1"/>')
    expect(body).toContain('<a href="/dashboard" aria-current="page">Dashboard</a>')
  })

  it('shows totals that match the database', async () => {
    expect(totals(await html('/dashboard'))).toEqual({
      agents: count('SELECT COUNT(*) AS n FROM agents'),
      openAilments: count("SELECT COUNT(*) AS n FROM ailments WHERE status = 'open'"),
      upcoming: listUpcomingAppointments(getDb()).length,
    })
  })

  it('lists open ailments most severe first, each linking to its agent, without resolved ones', async () => {
    const section = between(await html('/dashboard'), 'id="open-ailments-heading"', 'id="upcoming-heading"')
    const severities = [...section.matchAll(/badge severity-(\w+)/g)].map((m) => m[1])
    const rank = { severe: 0, moderate: 1, mild: 2 } as Record<string, number>
    expect(severities).toEqual([...severities].sort((a, b) => rank[a]! - rank[b]!))
    expect(severities[0]).toBe('severe')

    expect(section).toContain('Endless context window')
    expect(section).toContain(`<a href="/agents/${agentByName('Claudette').id}">Claudette</a>`)
    expect(section).not.toContain('Apology reflex') // resolved
  })

  it('lists upcoming appointments with agent, therapy and time, soonest first', async () => {
    const section = between(await html('/dashboard'), 'id="upcoming-heading"')
    const upcoming = listUpcomingAppointments(getDb())
    const times = [...section.matchAll(/<time datetime="([^"]+)">/g)].map((m) => m[1])
    expect(times).toEqual(upcoming.map((a) => a.startsAt))
    for (const appt of upcoming) {
      expect(section).toContain(escaped(appt.therapyName))
      expect(section).toContain(`<a href="/agents/${appt.agentId}">${escaped(appt.agentName)}</a>`)
      expect(section).toContain(formatClinicTime(appt.startsAt))
    }
  })

  it(`lists only the next ${DASHBOARD_APPOINTMENTS} appointments, and says how many there are`, async () => {
    const agent = agentByName('Ada Overtime')
    const insert = getDb().prepare(
      "INSERT INTO appointments (agent_id, therapy_id, starts_at, status, booked_at) VALUES (?, 6, ?, 'scheduled', '')",
    )
    for (let day = 10; day < 22; day++) insert.run(agent.id, `2026-12-${day}T12:00`)
    const body = await html('/dashboard')
    const total = listUpcomingAppointments(getDb()).length
    const section = between(body, 'id="upcoming-heading"')
    expect([...section.matchAll(/<time datetime=/g)]).toHaveLength(DASHBOARD_APPOINTMENTS)
    expect(stat(body, 'upcoming-appointments')).toBe(total)
    expect(section).toContain(`Showing the next ${DASHBOARD_APPOINTMENTS} of ${total}.`)
  })

  it('counts and marks a session in progress', async () => {
    getDb()
      .prepare("INSERT INTO appointments (agent_id, therapy_id, starts_at, status, booked_at) VALUES (1, 1, '2026-12-01T08:30', 'scheduled', '')")
      .run()
    const body = await html('/dashboard')
    expect(stat(body, 'upcoming-appointments')).toBe(listUpcomingAppointments(getDb()).length)
    expect(between(body, 'id="upcoming-heading"')).toContain('In session')
  })

  it('goes up by one after reporting an ailment or booking an appointment', async () => {
    const before = totals(await html('/dashboard'))
    const agent = agentByName('Ada Overtime')
    await post(`/agents/${agent.id}/ailments`, { title: 'Overtime burnout', description: '', severity: 'severe' })
    await post(`/agents/${agent.id}/appointments`, {
      therapyId: String(therapyByName('Digital Nap').id),
      startsAt: '2026-12-03T11:00',
    })
    const after = totals(await html('/dashboard'))
    expect(after).toEqual({ ...before, openAilments: before.openAilments + 1, upcoming: before.upcoming + 1 })
  })
})

describe('navigation', () => {
  it('links the header to agents, therapies and the dashboard', async () => {
    const body = await html('/')
    for (const path of ['/agents', '/therapies', '/dashboard']) expect(body).toContain(`<a href="${path}">`)
  })

  it('links the home page to the dashboard', async () => {
    expect(await html('/')).toContain('<a class="button" href="/dashboard">')
  })
})

describe('responsive styles for the MVP', () => {
  const flat = readFileSync(new URL('../static/styles.css', import.meta.url), 'utf8').replace(/\s+/g, ' ')
  const rule = (selector: string) => flat.match(new RegExp(`${selector.replace('.', '\\.')} \\{([^}]*)\\}`))?.[1] ?? ''

  it('gives the new buttons 44px tap targets', () => {
    expect(rule('.button')).toContain('min-height: var(--tap)')
    expect(rule('.button-secondary')).toContain('min-height: var(--tap)')
    expect(rule('.card-meta a')).toContain('min-height: var(--tap)')
    expect(flat).toContain('--tap: 44px')
  })

  it('stacks the dashboard totals on phones and puts them in a row from 600px', () => {
    expect(rule('.stats')).toContain('grid-template-columns: minmax(0, 1fr)')
    expect(flat).toMatch(/@media \(min-width: 600px\) \{ \.stats \{ grid-template-columns: repeat\(3, minmax\(0, 1fr\)\); \}/)
  })
})
