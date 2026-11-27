import { Layout } from '../components/Layout.js'
import { DESCRIPTION_MAX, EMPTY_FORM, TITLE_MAX, type AilmentFormValues } from '../ailmentForm.js'
import { SEVERITIES, type Agent, type Ailment } from '../db/types.js'

export type AgentDetailProps = {
  agent: Agent
  /** The agent's ailments, newest first. */
  ailments: Ailment[]
  /** Values to show in the report form; empty by default. */
  form?: AilmentFormValues
  /** Validation message from a rejected report, if any. */
  error?: string
}

export const AgentDetail = ({ agent, ailments, form = EMPTY_FORM, error }: AgentDetailProps) => (
  <Layout title={`${agent.name} · AgentClinic`}>
    <p class="back">
      <a href="/agents">← All agents</a>
    </p>
    <h1>{agent.name}</h1>
    <p class="lead">
      {agent.model} · {agent.role}
    </p>

    <section aria-labelledby="ailments-heading">
      <h2 id="ailments-heading">Ailments</h2>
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
                <time datetime={ailment.reportedAt}>Reported {ailment.reportedAt.slice(0, 10)}</time>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>

    <section aria-labelledby="report-heading">
      <h2 id="report-heading">Report an ailment</h2>
      {error && (
        <p class="form-error" role="alert">
          {error}
        </p>
      )}
      <form class="form" method="post" action={`/agents/${agent.id}/ailments`}>
        <label for="title">Title</label>
        <input id="title" name="title" type="text" required maxlength={TITLE_MAX} value={form.title} />

        <label for="description">Description (optional)</label>
        <textarea id="description" name="description" rows={4} maxlength={DESCRIPTION_MAX}>
          {form.description}
        </textarea>

        <label for="severity">Severity</label>
        <select id="severity" name="severity">
          {SEVERITIES.map((s) => (
            <option value={s} selected={s === form.severity}>
              {s}
            </option>
          ))}
        </select>

        <button type="submit">Report ailment</button>
      </form>
    </section>
  </Layout>
)
