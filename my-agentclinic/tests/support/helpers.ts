import { afterEach, beforeEach, vi } from 'vitest'
import { app } from '../../src/app.js'
import { getDb, listAgents, listTherapies, openDb, setDb } from '../../src/db/index.js'

/** The fixed "now" for MVP tests: Tue 1 Dec 2026, 09:00 clinic time. */
export const NOW = new Date(2026, 11, 1, 9, 0)

/** Give each test a fixed clock and a fresh seeded in-memory database (seeded at NOW). */
export function useFreshClinic() {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
    setDb(openDb(':memory:'))
  })
  afterEach(() => vi.useRealTimers())
}

export const html = async (path: string) => (await app.request(path)).text()

/** Submit a form the way a browser on this site would (same Origin). */
export const post = (path: string, fields: Record<string, string> = {}, origin = 'http://localhost') =>
  app.request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: origin },
    body: new URLSearchParams(fields).toString(),
  })

export const agentByName = (name: string) => {
  const agent = listAgents(getDb()).find((a) => a.name === name)
  if (!agent) throw new Error(`seed agent ${name} missing`)
  return agent
}

export const therapyByName = (name: string) => {
  const therapy = listTherapies(getDb()).find((t) => t.name === name)
  if (!therapy) throw new Error(`seed therapy ${name} missing`)
  return therapy
}

export const count = (sql: string, ...params: unknown[]) =>
  (getDb().prepare(sql).get(...params) as { n: number }).n

/** Text as Hono JSX writes it into HTML. */
export const escaped = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

/** The HTML between two markers. */
export const between = (body: string, start: string, end?: string) => {
  const from = body.indexOf(start)
  return body.slice(from, end ? body.indexOf(end, from) : undefined)
}
