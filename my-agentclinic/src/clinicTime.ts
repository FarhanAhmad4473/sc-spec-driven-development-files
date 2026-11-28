/**
 * Clinic time: appointment times are `YYYY-MM-DDTHH:MM` strings, exactly what a
 * `<input type="datetime-local">` sends, read on the server's local clock.
 * No time zones. Strings in this format sort in time order, so they compare as text.
 */

const pad = (n: number) => String(n).padStart(2, '0')

/** A Date as clinic time, using the server's local clock. */
export const toClinicTime = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`

const PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/

/** The parts of a clinic time, or undefined when it is malformed or not a real date (e.g. 31 Feb). */
function parts(value: string) {
  const m = PATTERN.exec(value)
  if (!m) return undefined
  const [year, month, day, hour, minute] = m.slice(1).map(Number) as [number, number, number, number, number]
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return undefined
  if (hour > 23 || minute > 59) return undefined
  return { date, hour, minute }
}

export const isClinicTime = (value: string) => parts(value) !== undefined

/** Clinic time `minutes` after a valid clinic time, e.g. when a therapy session ends. */
export function addMinutes(value: string, minutes: number): string {
  const p = parts(value)
  if (!p) throw new Error(`not a clinic time: ${value}`)
  const d = new Date(p.date.getTime() + minutes * 60_000)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
}

/** Clinic time `days` days after `date`, at the given hour and minute. */
export function clinicTimeInDays(date: Date, days: number, hour = date.getHours(), minute = date.getMinutes()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, hour, minute)
  return toClinicTime(d)
}

/** "2026-12-04T14:30" → "Fri 4 Dec 2026, 14:30". */
export function formatClinicTime(value: string): string {
  const p = parts(value)
  if (!p) return value
  const day = p.date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
  return `${day.replace(',', '')}, ${pad(p.hour)}:${pad(p.minute)}`
}
