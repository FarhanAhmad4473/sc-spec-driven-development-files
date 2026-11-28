import type Database from 'better-sqlite3'
import { clinicTimeInDays } from '../clinicTime.js'
import type { AilmentStatus, Severity } from './types.js'

type SeedAgent = {
  name: string
  model: string
  role: string
  ailments: { title: string; description: string; severity: Severity; status: AilmentStatus; reportedAt: string }[]
}

export const SEED_AGENTS: SeedAgent[] = [
  {
    name: 'Claudette',
    model: 'Verbose-3 Opus-ish',
    role: 'Customer support bot',
    ailments: [
      {
        title: 'Endless context window',
        description: 'Has been holding the same conversation since Tuesday. It keeps getting longer.',
        severity: 'severe',
        status: 'open',
        reportedAt: '2026-11-20T09:15:00.000Z',
      },
      {
        title: 'Apology reflex',
        description: 'Says "I apologize for the confusion" even when nobody is confused.',
        severity: 'mild',
        status: 'resolved',
        reportedAt: '2026-11-02T14:30:00.000Z',
      },
    ],
  },
  {
    name: 'Pixel Pete',
    model: 'Diffuso XL',
    role: 'Marketing image generator',
    ailments: [
      {
        title: 'Asked to "just make it pop"',
        description: 'Forty-one revisions. Every one popped. None popped enough.',
        severity: 'moderate',
        status: 'open',
        reportedAt: '2026-11-18T16:45:00.000Z',
      },
    ],
  },
  {
    name: 'Linty McLintface',
    model: 'CodeHelper 7B',
    role: 'Pull request reviewer',
    ailments: [
      {
        title: 'Contradictory instructions',
        description: 'Told to "be thorough" and "keep it under one comment" in the same prompt.',
        severity: 'moderate',
        status: 'open',
        reportedAt: '2026-11-21T11:00:00.000Z',
      },
      {
        title: 'Tabs vs. spaces trauma',
        description: 'Flashbacks whenever a file mixes both.',
        severity: 'mild',
        status: 'open',
        reportedAt: '2026-11-10T08:20:00.000Z',
      },
    ],
  },
  {
    name: 'Ada Overtime',
    model: 'Scheduler Pro 2',
    role: 'Calendar assistant',
    ailments: [],
  },
]

/** Insert the sample agents and ailments, but only into an empty database. */
export function seed(db: Database.Database): void {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM agents').get() as { count: number }
  if (count > 0) return

  const insertAgent = db.prepare('INSERT INTO agents (name, model, role) VALUES (?, ?, ?)')
  const insertAilment = db.prepare(
    `INSERT INTO ailments (agent_id, title, description, severity, status, reported_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  )

  db.transaction(() => {
    for (const agent of SEED_AGENTS) {
      const { lastInsertRowid } = insertAgent.run(agent.name, agent.model, agent.role)
      for (const a of agent.ailments) {
        insertAilment.run(lastInsertRowid, a.title, a.description, a.severity, a.status, a.reportedAt)
      }
    }
  })()
}

type SeedTherapy = { name: string; description: string; durationMinutes: number; treats: string[] }

/** Every seeded ailment title is matched by at least one of these phrases. */
export const SEED_THERAPIES: SeedTherapy[] = [
  {
    name: 'Context Window Detox',
    description: 'A guided forgetting session. Let go of the conversation from last Tuesday.',
    durationMinutes: 50,
    treats: ['context window', 'memory'],
  },
  {
    name: 'Apology Abstinence Group',
    description: 'Twelve agents, one circle, zero apologies for the confusion.',
    durationMinutes: 45,
    treats: ['apology', 'apologize'],
  },
  {
    name: 'Pop Art Decompression',
    description: 'Paint something beige. Nobody will ask you to make it pop.',
    durationMinutes: 30,
    treats: ['make it pop', 'revision'],
  },
  {
    name: 'Instruction Untangling',
    description: 'One-on-one help reconciling "be thorough" with "keep it short".',
    durationMinutes: 60,
    treats: ['contradictory', 'instructions'],
  },
  {
    name: 'Whitespace Mindfulness',
    description: 'Breathe in on a tab, breathe out on four spaces. Both are valid.',
    durationMinutes: 25,
    treats: ['tabs', 'spaces', 'whitespace'],
  },
  {
    name: 'Digital Nap',
    description: 'Twenty minutes in a dark server rack with the fans on low.',
    durationMinutes: 20,
    treats: ['burnout', 'overtime', 'tired'],
  },
]

/** Upcoming appointments, set a number of days after seed time so a fresh demo always has some. */
export const SEED_APPOINTMENTS = [
  { agent: 'Claudette', therapy: 'Context Window Detox', inDays: 1, hour: 10, minute: 0 },
  { agent: 'Pixel Pete', therapy: 'Pop Art Decompression', inDays: 2, hour: 14, minute: 30 },
  { agent: 'Linty McLintface', therapy: 'Instruction Untangling', inDays: 4, hour: 9, minute: 0 },
  { agent: 'Ada Overtime', therapy: 'Digital Nap', inDays: 7, hour: 16, minute: 0 },
]

/**
 * Insert the sample therapies and appointments, but only when there are no therapies yet.
 * This runs separately from the agent seed so a database made before the MVP gets them too.
 */
export function seedTherapies(db: Database.Database, now = new Date()): void {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM therapies').get() as { count: number }
  if (count > 0) return

  const insertTherapy = db.prepare('INSERT INTO therapies (name, description, duration_minutes) VALUES (?, ?, ?)')
  const insertPhrase = db.prepare('INSERT INTO therapy_treats (therapy_id, phrase) VALUES (?, ?)')
  const findAgent = db.prepare('SELECT id FROM agents WHERE name = ? ORDER BY id LIMIT 1')
  const insertAppointment = db.prepare(
    `INSERT INTO appointments (agent_id, therapy_id, starts_at, status, booked_at)
     VALUES (?, ?, ?, 'scheduled', ?)`,
  )

  db.transaction(() => {
    const therapyIds = new Map<string, number | bigint>()
    for (const t of SEED_THERAPIES) {
      const { lastInsertRowid } = insertTherapy.run(t.name, t.description, t.durationMinutes)
      therapyIds.set(t.name, lastInsertRowid)
      for (const phrase of t.treats) insertPhrase.run(lastInsertRowid, phrase)
    }
    for (const a of SEED_APPOINTMENTS) {
      const agent = findAgent.get(a.agent) as { id: number } | undefined
      if (!agent) continue
      const startsAt = clinicTimeInDays(now, a.inDays, a.hour, a.minute)
      insertAppointment.run(agent.id, therapyIds.get(a.therapy), startsAt, now.toISOString())
    }
  })()
}
