import { describe, expect, it } from 'vitest'
import { app } from '../src/app.js'
import { getDb, listTherapies, openDb } from '../src/db/index.js'
import { therapyTreats } from '../src/db/match.js'
import { SEED_AGENTS, SEED_THERAPIES } from '../src/db/seed.js'
import { escaped, html, useFreshClinic } from './support/helpers.js'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

useFreshClinic()

describe('therapies data', () => {
  it('seeds every therapy with its phrases', () => {
    const therapies = listTherapies(getDb())
    expect(therapies.map((t) => t.name).sort()).toEqual(SEED_THERAPIES.map((t) => t.name).sort())
    for (const seed of SEED_THERAPIES) {
      expect(therapies.find((t) => t.name === seed.name)?.treats).toEqual(seed.treats)
    }
  })

  it('treats every seeded ailment with at least one seeded therapy', () => {
    const therapies = listTherapies(getDb())
    for (const ailment of SEED_AGENTS.flatMap((a) => a.ailments)) {
      expect(therapies.some((t) => therapyTreats(t, ailment)), ailment.title).toBe(true)
    }
  })

  it('does not seed therapies twice when reopening a database', () => {
    const dir = mkdtempSync(join(tmpdir(), 'agentclinic-'))
    try {
      const file = join(dir, 'test.db')
      openDb(file).close()
      const db = openDb(file)
      const { n } = db.prepare('SELECT COUNT(*) AS n FROM therapies').get() as { n: number }
      db.close()
      expect(n).toBe(SEED_THERAPIES.length)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('therapyTreats', () => {
  const detox = { treats: ['context window'] }

  it('matches a phrase anywhere in the title, ignoring case', () => {
    expect(therapyTreats(detox, { title: 'Endless Context Window' })).toBe(true)
    expect(therapyTreats(detox, { title: 'context window overflow' })).toBe(true)
  })

  it('does not match unrelated titles', () => {
    expect(therapyTreats(detox, { title: 'Tabs vs. spaces trauma' })).toBe(false)
    expect(therapyTreats(detox, { title: 'Window shopping' })).toBe(false)
  })

  it('matches whole words only', () => {
    const whitespace = { treats: ['spaces', 'tabs'] }
    expect(therapyTreats(whitespace, { title: 'Tabs vs. spaces trauma' })).toBe(true)
    expect(therapyTreats(whitespace, { title: 'Namespaces confusion' })).toBe(false)
    expect(therapyTreats(whitespace, { title: 'Too many browser tabsets' })).toBe(false)
  })

  it('also looks in the description', () => {
    expect(therapyTreats(detox, { title: 'Feeling bloated', description: 'My context window is full.' })).toBe(true)
  })
})

describe('GET /therapies', () => {
  it('returns an HTML page inside the layout', async () => {
    const res = await app.request('/therapies')
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toMatch(/^text\/html/)
    const body = await res.text()
    expect(body).toContain('<meta name="viewport" content="width=device-width, initial-scale=1"/>')
    expect(body).toContain('<link rel="stylesheet" href="/static/styles.css"/>')
  })

  it('lists every therapy with its description, duration and the ailments it treats', async () => {
    const body = await html('/therapies')
    for (const t of SEED_THERAPIES) {
      const start = body.indexOf(`<span class="card-title">${escaped(t.name)}</span>`)
      expect(start, t.name).toBeGreaterThan(-1)
      const card = body.slice(start, body.indexOf('</li>', start))
      expect(card).toContain(escaped(t.description))
      expect(card).toContain(`${t.durationMinutes} min`)
      for (const phrase of t.treats) expect(card).toContain(`<span class="chip">${escaped(phrase)}</span>`)
    }
  })

  it('marks Therapies as the current header link', async () => {
    const body = await html('/therapies')
    expect(body).toContain('<a href="/therapies" aria-current="page">Therapies</a>')
    expect(body).toContain('<a href="/dashboard">Dashboard</a>')
  })
})
