import type Database from 'better-sqlite3'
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
