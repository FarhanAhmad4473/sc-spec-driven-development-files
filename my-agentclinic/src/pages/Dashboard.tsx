import { Layout } from '../components/Layout.js'
import { formatClinicTime } from '../clinicTime.js'
import type { AppointmentView, ClinicSummary, OpenAilment } from '../db/types.js'

export type DashboardProps = {
  summary: ClinicSummary
  /** Open ailments across all agents, most severe first. */
  openAilments: OpenAilment[]
  /** The next few upcoming appointments across all agents, soonest first; the summary counts them all. */
  appointments: AppointmentView[]
}

export const Dashboard = ({ summary, openAilments, appointments }: DashboardProps) => (
  <Layout title="Dashboard · AgentClinic" current="dashboard">
    <h1>Dashboard</h1>
    <p class="lead">Who is hurting, and who is on the couch next.</p>

    <dl class="stats">
      <div class="stat">
        <dt>Agents</dt>
        <dd data-stat="agents">{summary.agents}</dd>
      </div>
      <div class="stat">
        <dt>Open ailments</dt>
        <dd data-stat="open-ailments">{summary.openAilments}</dd>
      </div>
      <div class="stat">
        <dt>Upcoming appointments</dt>
        <dd data-stat="upcoming-appointments">{summary.upcomingAppointments}</dd>
      </div>
    </dl>

    <section aria-labelledby="open-ailments-heading">
      <h2 id="open-ailments-heading">Open ailments</h2>
      {openAilments.length === 0 ? (
        <p class="empty">No open ailments. Suspiciously healthy in here.</p>
      ) : (
        <ul class="card-list">
          {openAilments.map((ailment) => (
            <li class="card dashboard-ailment">
              <span class="card-title">{ailment.title}</span>
              <span class="card-meta">
                <span class={`badge severity-${ailment.severity}`}>{ailment.severity}</span>
                <a href={`/agents/${ailment.agentId}`}>{ailment.agentName}</a>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>

    <section aria-labelledby="upcoming-heading">
      <h2 id="upcoming-heading">Upcoming appointments</h2>
      {appointments.length === 0 ? (
        <p class="empty">Nobody is booked in. The couch is lonely.</p>
      ) : (
        <ul class="card-list">
          {appointments.map((appt) => (
            <li class="card dashboard-appointment">
              <span class="card-title">{appt.therapyName}</span>
              <span class="card-meta">
                {appt.inProgress && <span class="badge in-session">In session</span>}
                <time datetime={appt.startsAt}>{formatClinicTime(appt.startsAt)}</time>
                <a href={`/agents/${appt.agentId}`}>{appt.agentName}</a>
              </span>
            </li>
          ))}
        </ul>
      )}
      {summary.upcomingAppointments > appointments.length && (
        <p class="more">
          Showing the next {appointments.length} of {summary.upcomingAppointments}. See each agent's page for the rest.
        </p>
      )}
    </section>
  </Layout>
)
