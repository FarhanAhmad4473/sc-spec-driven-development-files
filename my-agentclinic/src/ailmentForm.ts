import { SEVERITIES, type Severity } from './db/types.js'

export const TITLE_MAX = 100
export const DESCRIPTION_MAX = 1000

/** What the visitor typed into the report-an-ailment form, kept so it can be shown again. */
export type AilmentFormValues = {
  title: string
  description: string
  severity: string
}

export const EMPTY_FORM: AilmentFormValues = { title: '', description: '', severity: 'mild' }

export type AilmentFormResult =
  | { ok: true; title: string; description: string; severity: Severity }
  | { ok: false; error: string; values: AilmentFormValues }

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

export function parseAilmentForm(body: Record<string, unknown>): AilmentFormResult {
  const values = { title: text(body.title), description: text(body.description), severity: text(body.severity) }

  let error: string | undefined
  if (!values.title) error = 'Please give the ailment a title.'
  else if (values.title.length > TITLE_MAX) error = `The title must be ${TITLE_MAX} characters or fewer.`
  else if (values.description.length > DESCRIPTION_MAX)
    error = `The description must be ${DESCRIPTION_MAX} characters or fewer.`
  else if (!(SEVERITIES as readonly string[]).includes(values.severity))
    error = 'Please choose a severity: mild, moderate or severe.'

  if (error) return { ok: false, error, values }
  return { ok: true, title: values.title, description: values.description, severity: values.severity as Severity }
}
