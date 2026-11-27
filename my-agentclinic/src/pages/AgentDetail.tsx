import { Layout } from '../components/Layout.js'
import { DESCRIPTION_MAX, EMPTY_FORM, TITLE_MAX, type AilmentField, type AilmentFormValues } from '../ailmentForm.js'
import { SEVERITIES, type Agent, type Ailment } from '../db/types.js'

export type AgentDetailProps = {
  agent: Agent
  /** The agent's ailments, newest first. */
  ailments: Ailment[]
  /** Values to show in the report form; empty by default. */
  form?: AilmentFormValues
  /** Validation message from a rejected report, and the field it is about. */
  error?: { field: AilmentField; message: string }
  /** True right after an ailment was reported, to show a confirmation. */
  reported?: boolean
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** "2026-11-27T…" → "27 Nov 2026" (UTC, so the date never shifts with the server's time zone). */
const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

export const AgentDetail = ({ agent, ailments, form = EMPTY_FORM, error, reported }: AgentDetailProps) => {
  /** Accessibility attributes for a form field: flag it and point at the message when it failed. */
  const invalid = (field: AilmentField) =>
    error?.field === field ? { 'aria-invalid': 'true', 'aria-describedby': 'form-error' } : {}

  return (
    <Layout title={`${error ? 'Error: ' : ''}${agent.name} · AgentClinic`} current="agents">
      <p class="back">
        <a href="/agents">
          <span aria-hidden="true">{'← '}</span>All agents
        </a>
      </p>
      <h1>{agent.name}</h1>
      <p class="lead">
        {agent.model} · {agent.role}
      </p>

      <section aria-labelledby="ailments-heading">
        <h2 id="ailments-heading">Ailments</h2>
        {reported && (
          <p class="form-success" role="status">
            Ailment logged. Rest is prescribed.
          </p>
        )}
        {ailments.length === 0 ? (
          <p class="empty">No ailments reported. A rare, well-rested agent.</p>
        ) : (
          <ul class="card-list">
            {ailments.map((ailment) => (
              <li class="card ailment">
                <span class="card-title">{ailment.title}</span>
                {ailment.description && <p class="ailment-description">{ailment.description}</p>}
                <span class="card-meta">
                  <span class={`badge severity-${ailment.severity}`}>{ailment.severity}</span>
                  <span class={`badge status-${ailment.status}`}>{ailment.status}</span>
                  <time datetime={ailment.reportedAt}>Reported {formatDate(ailment.reportedAt)}</time>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="report-heading">
        <h2 id="report-heading">Report an ailment</h2>
        {error && (
          <p class="form-error" id="form-error" role="alert">
            {error.message}
          </p>
        )}
        <form class="form" method="post" action={`/agents/${agent.id}/ailments`}>
          <label for="title">Title</label>
          <input
            id="title"
            name="title"
            type="text"
            required
            maxlength={TITLE_MAX}
            value={form.title}
            autofocus={error?.field === 'title'}
            {...invalid('title')}
          />

          <label for="description">Description (optional)</label>
          <textarea
            id="description"
            name="description"
            rows={4}
            maxlength={DESCRIPTION_MAX}
            autofocus={error?.field === 'description'}
            {...invalid('description')}
          >
            {form.description}
          </textarea>

          <label for="severity">Severity</label>
          <select id="severity" name="severity" autofocus={error?.field === 'severity'} {...invalid('severity')}>
            {SEVERITIES.map((s) => (
              <option value={s} selected={s === form.severity}>
                {capitalize(s)}
              </option>
            ))}
          </select>

          <button type="submit">Report ailment</button>
        </form>
      </section>
    </Layout>
  )
}
