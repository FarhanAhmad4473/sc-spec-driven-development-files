import { clinicTimeInDays, isClinicTime, toClinicTime } from './clinicTime.js'

/** How far ahead an appointment may be booked. */
export const MAX_DAYS_AHEAD = 365

/** What the visitor chose in the book-a-therapy form, kept so it can be shown again. */
export type AppointmentFormValues = {
  therapyId: string
  startsAt: string
}

export type AppointmentField = keyof AppointmentFormValues

export const EMPTY_BOOKING: AppointmentFormValues = { therapyId: '', startsAt: '' }

/** Facts the parser needs from the database, passed in so it stays a plain function. */
export type BookingChecks = {
  therapyExists: (id: number) => boolean
  agentBookedAt: (startsAt: string) => boolean
  now?: Date
}

export type AppointmentFormResult =
  | { ok: true; therapyId: number; startsAt: string }
  | { ok: false; field: AppointmentField; error: string; values: AppointmentFormValues }

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

/** Apply the booking rules from specs/2026-11-28-mvp/requirements.md. */
export function parseAppointmentForm(body: Record<string, unknown>, checks: BookingChecks): AppointmentFormResult {
  const values = { therapyId: text(body.therapyId), startsAt: text(body.startsAt) }
  const fail = (field: AppointmentField, error: string): AppointmentFormResult => ({ ok: false, field, error, values })
  const now = checks.now ?? new Date()

  const therapyId = /^[1-9]\d*$/.test(values.therapyId) ? Number(values.therapyId) : undefined
  if (therapyId === undefined || !checks.therapyExists(therapyId)) return fail('therapyId', 'Please choose a therapy.')

  if (!values.startsAt) return fail('startsAt', 'Please choose a date and time.')
  if (!isClinicTime(values.startsAt)) return fail('startsAt', 'Please enter a real date and time.')
  if (values.startsAt <= toClinicTime(now)) return fail('startsAt', 'Please choose a time in the future.')
  if (values.startsAt > clinicTimeInDays(now, MAX_DAYS_AHEAD))
    return fail('startsAt', `Appointments can be booked up to ${MAX_DAYS_AHEAD} days ahead.`)
  if (checks.agentBookedAt(values.startsAt))
    return fail('startsAt', 'You already have an appointment at that time. Even agents can only be on one couch.')

  return { ok: true, therapyId, startsAt: values.startsAt }
}
