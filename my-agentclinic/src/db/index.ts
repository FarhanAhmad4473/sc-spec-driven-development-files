import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import Database from 'better-sqlite3'
import { toClinicTime } from '../clinicTime.js'
import { MVP_SCHEMA, SCHEMA } from './schema.js'
import { seed, seedTherapies } from './seed.js'
import type {
  Agent,
  AgentSummary,
  Ailment,
  Appointment,
  AppointmentView,
  ClinicSummary,
  NewAilment,
  NewAppointment,
  OpenAilment,
  Therapy,
} from './types.js'

export type Db = Database.Database

export const DEFAULT_DB_PATH = 'data/agentclinic.db'

/** Open a database file (or ':memory:'), create the tables, and seed it if it is empty. */
export function openDb(path: string): Db {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const db = new Database(path)
  db.pragma('foreign_keys = ON')
  db.exec(SCHEMA)
  db.exec(MVP_SCHEMA)
  seed(db)
  seedTherapies(db)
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

// ---- Therapies ----

type TherapyRow = { id: number; name: string; description: string; duration_minutes: number; treats: string | null }

const THERAPY_SELECT = `
  SELECT t.id, t.name, t.description, t.duration_minutes,
         (SELECT group_concat(phrase, char(31)) FROM (SELECT phrase FROM therapy_treats WHERE therapy_id = t.id ORDER BY rowid)) AS treats
    FROM therapies t`

const toTherapy = (r: TherapyRow): Therapy => ({
  id: r.id,
  name: r.name,
  description: r.description,
  durationMinutes: r.duration_minutes,
  treats: r.treats ? r.treats.split('\x1f') : [],
})

/** Every therapy, by name, with the phrases for the ailments it treats. */
export function listTherapies(db: Db): Therapy[] {
  return (db.prepare(`${THERAPY_SELECT} ORDER BY t.name`).all() as TherapyRow[]).map(toTherapy)
}

export function getTherapy(db: Db, id: number): Therapy | undefined {
  const row = db.prepare(`${THERAPY_SELECT} WHERE t.id = ?`).get(id) as TherapyRow | undefined
  return row && toTherapy(row)
}

// ---- Appointments ----

type AppointmentRow = {
  id: number
  agent_id: number
  therapy_id: number
  starts_at: string
  status: Appointment['status']
  booked_at: string
}

const toAppointment = (r: AppointmentRow): Appointment => ({
  id: r.id,
  agentId: r.agent_id,
  therapyId: r.therapy_id,
  startsAt: r.starts_at,
  status: r.status,
  bookedAt: r.booked_at,
})

/** SQL for when appointment `p` ends: its start plus its therapy `t`'s duration, in clinic time. */
const ENDS_AT = `strftime('%Y-%m-%dT%H:%M', p.starts_at, '+' || t.duration_minutes || ' minutes')`

export type UpcomingOptions = {
  /** Only this agent's appointments; all agents when left out. */
  agentId?: number
  /** At most this many, soonest first; all when left out. */
  limit?: number
  now?: Date
}

/**
 * Scheduled appointments that have not ended yet (in session now, or later), soonest first,
 * with agent and therapy names.
 */
export function listUpcomingAppointments(
  db: Db,
  { agentId, limit, now = new Date() }: UpcomingOptions = {},
): AppointmentView[] {
  const clinicNow = toClinicTime(now)
  const rows = db
    .prepare(
      `SELECT p.*, a.name AS agent_name, t.name AS therapy_name, ${ENDS_AT} AS ends_at
         FROM appointments p
         JOIN agents a ON a.id = p.agent_id
         JOIN therapies t ON t.id = p.therapy_id
        WHERE p.status = 'scheduled' AND ${ENDS_AT} > ? AND (? IS NULL OR p.agent_id = ?)
        ORDER BY p.starts_at, p.id
        LIMIT ?`,
    )
    .all(clinicNow, agentId ?? null, agentId ?? null, limit ?? -1) as (AppointmentRow & {
    agent_name: string
    therapy_name: string
    ends_at: string
  })[]
  return rows.map((r) => ({
    ...toAppointment(r),
    agentName: r.agent_name,
    therapyName: r.therapy_name,
    endsAt: r.ends_at,
    inProgress: r.starts_at <= clinicNow,
  }))
}

export function getAppointment(db: Db, id: number): Appointment | undefined {
  const row = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id) as AppointmentRow | undefined
  return row && toAppointment(row)
}

/** True when one of the agent's scheduled appointments overlaps the session from `startsAt` to `endsAt`. */
export function hasOverlappingAppointment(db: Db, agentId: number, startsAt: string, endsAt: string): boolean {
  return (
    db
      .prepare(
        `SELECT 1 FROM appointments p JOIN therapies t ON t.id = p.therapy_id
          WHERE p.agent_id = ? AND p.status = 'scheduled' AND p.starts_at < ? AND ${ENDS_AT} > ?`,
      )
      .get(agentId, endsAt, startsAt) !== undefined
  )
}

/** Save a new appointment as scheduled, stamped with the current time. */
export function addAppointment(db: Db, input: NewAppointment): Appointment {
  const row = db
    .prepare(
      `INSERT INTO appointments (agent_id, therapy_id, starts_at, status, booked_at)
       VALUES (?, ?, ?, 'scheduled', ?)
       RETURNING *`,
    )
    .get(input.agentId, input.therapyId, input.startsAt, new Date().toISOString()) as AppointmentRow
  return toAppointment(row)
}

/** Mark an appointment cancelled; cancelling one that already is changes nothing. */
export function cancelAppointment(db: Db, id: number): void {
  db.prepare("UPDATE appointments SET status = 'cancelled' WHERE id = ?").run(id)
}

// ---- Dashboard ----

/** Open ailments across all agents: most severe first, then newest. */
export function listOpenAilments(db: Db): OpenAilment[] {
  const rows = db
    .prepare(
      `SELECT i.*, a.name AS agent_name
         FROM ailments i
         JOIN agents a ON a.id = i.agent_id
        WHERE i.status = 'open'
        ORDER BY CASE i.severity WHEN 'severe' THEN 0 WHEN 'moderate' THEN 1 ELSE 2 END,
                 i.reported_at DESC, i.id DESC`,
    )
    .all() as (AilmentRow & { agent_name: string })[]
  return rows.map((r) => ({ ...toAilment(r), agentName: r.agent_name }))
}

/** The totals at the top of the dashboard. */
export function countSummary(db: Db, now = new Date()): ClinicSummary {
  return db
    .prepare(
      `SELECT (SELECT COUNT(*) FROM agents) AS agents,
              (SELECT COUNT(*) FROM ailments WHERE status = 'open') AS openAilments,
              (SELECT COUNT(*) FROM appointments p JOIN therapies t ON t.id = p.therapy_id
                WHERE p.status = 'scheduled' AND ${ENDS_AT} > ?) AS upcomingAppointments`,
    )
    .get(toClinicTime(now)) as ClinicSummary
}
