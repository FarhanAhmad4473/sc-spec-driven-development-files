import { Layout } from '../components/Layout.js'
import { DESCRIPTION_MAX, EMPTY_FORM, TITLE_MAX, type AilmentField, type AilmentFormValues } from '../ailmentForm.js'
import { EMPTY_BOOKING, type AppointmentField, type AppointmentFormValues } from '../appointmentForm.js'
import { formatClinicTime } from '../clinicTime.js'
import { therapyTreats } from '../db/match.js'
import { SEVERITIES, type Agent, type Ailment, type AppointmentView, type Therapy } from '../db/types.js'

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
  /** Every therapy, for the booking form. */
  therapies: Therapy[]
  /** The agent's upcoming appointments, soonest first. */
  appointments: AppointmentView[]
  /** Values to show in the booking form; empty by default. */
  booking?: AppointmentFormValues
  /** Validation message from a rejected booking, and the field it is about. */
  bookingError?: { field: AppointmentField; message: string }
  /** Set right after an appointment was booked or cancelled, to show a confirmation. */
  appointmentNotice?: 'booked' | 'cancelled'
  /** Why an appointment could not be cancelled. */
  appointmentError?: string
}

const NOTICES = {
  booked: 'Appointment booked. Your couch awaits.',
  cancelled: 'Appointment cancelled. The couch will miss you.',
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** "2026-11-27T…" → "27 Nov 2026", on the clinic clock (the server's local time), like appointments. */
const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export const AgentDetail = ({
  agent,
  ailments,
  form = EMPTY_FORM,
  error,
  reported,
  therapies,
  appointments,
  booking = EMPTY_BOOKING,
  bookingError,
  appointmentNotice,
  appointmentError,
}: AgentDetailProps) => {
  /** Accessibility attributes for a form field: flag it and point at the message when it failed. */
  const invalid = (field: AilmentField) =>
    error?.field === field ? { 'aria-invalid': 'true', 'aria-describedby': 'form-error' } : {}
  const bookingInvalid = (field: AppointmentField) =>
    bookingError?.field === field ? { 'aria-invalid': 'true', 'aria-describedby': 'booking-error' } : {}

  // Therapies that treat one of the agent's open ailments are recommended first.
  const open = ailments.filter((a) => a.status === 'open')
  const recommended = therapies.filter((t) => open.some((a) => therapyTreats(t, a)))
  const others = therapies.filter((t) => !recommended.includes(t))
  const therapyOption = (t: Therapy) => (
    <option value={String(t.id)} selected={String(t.id) === booking.therapyId}>
      {t.name} ({t.durationMinutes} min)
    </option>
  )

  return (
    <Layout title={`${error || bookingError || appointmentError ? 'Error: ' : ''}${agent.name} · AgentClinic`} current="agents">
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

      <section aria-labelledby="appointments-heading">
        <h2 id="appointments-heading">Appointments</h2>
        {appointmentNotice && (
          <p class="form-success" role="status">
            {NOTICES[appointmentNotice]}
          </p>
        )}
        {appointmentError && (
          <p class="form-error" role="alert">
            {appointmentError}
          </p>
        )}
        {appointments.length === 0 ? (
          <p class="empty">No upcoming appointments. Book one below.</p>
        ) : (
          <ul class="card-list">
            {appointments.map((appt) => {
              const when = formatClinicTime(appt.startsAt)
              return (
                <li class="card appointment">
                  <div class="appointment-info">
                    <span class="card-title">{appt.therapyName}</span>
                    <span class="card-meta">
                      {appt.inProgress && <span class="badge in-session">In session</span>}
                      <time datetime={appt.startsAt}>{when}</time>
                    </span>
                  </div>
                  {!appt.inProgress && (
                    <form class="inline-form" method="post" action={`/appointments/${appt.id}/cancel`}>
                      <button type="submit" class="button-secondary" aria-label={`Cancel ${appt.therapyName} on ${when}`}>
                        Cancel
                      </button>
                    </form>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        <h3 id="book-heading">Book a therapy</h3>
        {bookingError && (
          <p class="form-error" id="booking-error" role="alert">
            {bookingError.message}
          </p>
        )}
        <form class="form" method="post" action={`/agents/${agent.id}/appointments`} aria-labelledby="book-heading">
          <label for="therapyId">Therapy</label>
          <select
            id="therapyId"
            name="therapyId"
            required
            autofocus={bookingError?.field === 'therapyId'}
            {...bookingInvalid('therapyId')}
          >
            <option value="" selected={booking.therapyId === ''}>
              Choose a therapy…
            </option>
            {recommended.length > 0 && <optgroup label="Recommended for you">{recommended.map(therapyOption)}</optgroup>}
            {others.length > 0 && (
              <optgroup label={recommended.length > 0 ? 'Other therapies' : 'All therapies'}>
                {others.map(therapyOption)}
              </optgroup>
            )}
          </select>

          <label for="startsAt">Date and time</label>
          <input
            id="startsAt"
            name="startsAt"
            type="datetime-local"
            required
            value={booking.startsAt}
            autofocus={bookingError?.field === 'startsAt'}
            {...bookingInvalid('startsAt')}
          />

          <button type="submit">Book appointment</button>
        </form>
      </section>
    </Layout>
  )
}
