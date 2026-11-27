import { SEVERITIES, type Severity } from './db/types.js'

export const TITLE_MAX = 100
export const DESCRIPTION_MAX = 1000

/** What the visitor typed into the report-an-ailment form, kept so it can be shown again. */
export type AilmentFormValues = {
  title: string
  description: string
  severity: string
}

export type AilmentField = keyof AilmentFormValues

export const EMPTY_FORM: AilmentFormValues = { title: '', description: '', severity: 'mild' }

export type AilmentFormResult =
  | { ok: true; title: string; description: string; severity: Severity }
  | { ok: false; field: AilmentField; error: string; values: AilmentFormValues }

/** Read a text field: browsers send line breaks as \r\n, so normalize them before counting. */
const text = (v: unknown) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').trim() : '')

/** Count characters the way SQLite's length() does (code points, so an emoji counts as 1). */
const charCount = (s: string) => [...s].length

export function parseAilmentForm(body: Record<string, unknown>): AilmentFormResult {
  const values = { title: text(body.title), description: text(body.description), severity: text(body.severity) }
  const fail = (field: AilmentField, error: string): AilmentFormResult => ({ ok: false, field, error, values })

  if (!values.title) return fail('title', 'Please give the ailment a title.')
  if (charCount(values.title) > TITLE_MAX) return fail('title', `The title must be ${TITLE_MAX} characters or fewer.`)
  if (charCount(values.description) > DESCRIPTION_MAX)
    return fail('description', `The description must be ${DESCRIPTION_MAX} characters or fewer.`)
  if (!(SEVERITIES as readonly string[]).includes(values.severity))
    return fail('severity', 'Please choose a severity: mild, moderate or severe.')

  return { ok: true, title: values.title, description: values.description, severity: values.severity as Severity }
}
