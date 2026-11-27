import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import Database from 'better-sqlite3'
import { SCHEMA } from './schema.js'
import { seed } from './seed.js'
import type { Agent, AgentSummary, Ailment, NewAilment } from './types.js'

export type Db = Database.Database

export const DEFAULT_DB_PATH = 'data/agentclinic.db'

/** Open a database file (or ':memory:'), create the tables, and seed it if it is empty. */
export function openDb(path: string): Db {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const db = new Database(path)
  db.pragma('foreign_keys = ON')
  db.exec(SCHEMA)
  seed(db)
  return db
}

let shared: Db | undefined

/** The app's database, opened once from DB_PATH (default data/agentclinic.db). */
export function getDb(): Db {
  shared ??= openDb(process.env.DB_PATH ?? DEFAULT_DB_PATH)
  return shared
}

/** Swap in a different database (tests use this to start each test from fresh seed data). */
export function setDb(db: Db): void {
  shared = db
}

type AilmentRow = {
  id: number
  agent_id: number
  title: string
  description: string
  severity: Ailment['severity']
  status: Ailment['status']
  reported_at: string
}

const toAilment = (r: AilmentRow): Ailment => ({
  id: r.id,
  agentId: r.agent_id,
  title: r.title,
  description: r.description,
  severity: r.severity,
  status: r.status,
  reportedAt: r.reported_at,
})

export function listAgents(db: Db): AgentSummary[] {
  return db
    .prepare(
      `SELECT a.id, a.name, a.model, a.role,
              COUNT(i.id) AS openAilments
         FROM agents a
         LEFT JOIN ailments i ON i.agent_id = a.id AND i.status = 'open'
        GROUP BY a.id
        ORDER BY a.name`,
    )
    .all() as AgentSummary[]
}

export function getAgent(db: Db, id: number): Agent | undefined {
  return db.prepare('SELECT id, name, model, role FROM agents WHERE id = ?').get(id) as Agent | undefined
}

/** An agent's ailments, newest first. */
export function listAilments(db: Db, agentId: number): Ailment[] {
  const rows = db
    .prepare('SELECT * FROM ailments WHERE agent_id = ? ORDER BY reported_at DESC, id DESC')
    .all(agentId) as AilmentRow[]
  return rows.map(toAilment)
}

/** Save a newly reported ailment as open, stamped with the current time. */
export function addAilment(db: Db, input: NewAilment): Ailment {
  const row = db
    .prepare(
      `INSERT INTO ailments (agent_id, title, description, severity, status, reported_at)
       VALUES (?, ?, ?, ?, 'open', ?)
       RETURNING *`,
    )
    .get(input.agentId, input.title, input.description, input.severity, new Date().toISOString()) as AilmentRow
  return toAilment(row)
}
