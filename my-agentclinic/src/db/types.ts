export const SEVERITIES = ['mild', 'moderate', 'severe'] as const
export type Severity = (typeof SEVERITIES)[number]

export const AILMENT_STATUSES = ['open', 'resolved'] as const
export type AilmentStatus = (typeof AILMENT_STATUSES)[number]

export type Agent = {
  id: number
  name: string
  model: string
  role: string
}

/** An agent as shown on the /agents list, with how many ailments are still open. */
export type AgentSummary = Agent & { openAilments: number }

export type Ailment = {
  id: number
  agentId: number
  title: string
  description: string
  severity: Severity
  status: AilmentStatus
  reportedAt: string
}

export type NewAilment = {
  agentId: number
  title: string
  description: string
  severity: Severity
}

export type Therapy = {
  id: number
  name: string
  description: string
  durationMinutes: number
  /** Lowercase phrases for the kinds of ailment this therapy treats, e.g. "context window". */
  treats: string[]
}

export const APPOINTMENT_STATUSES = ['scheduled', 'cancelled'] as const
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number]

export type Appointment = {
  id: number
  agentId: number
  therapyId: number
  /** Clinic time, `YYYY-MM-DDTHH:MM` (no time zone). */
  startsAt: string
  status: AppointmentStatus
  bookedAt: string
}

/** An appointment with what is needed to show it. */
export type AppointmentView = Appointment & {
  agentName: string
  therapyName: string
  /** Clinic time the session ends: start plus the therapy's duration. */
  endsAt: string
  /** True when the session has started but not yet ended. */
  inProgress: boolean
}

export type NewAppointment = {
  agentId: number
  therapyId: number
  startsAt: string
}

/** An open ailment as shown on the dashboard, with whose it is. */
export type OpenAilment = Ailment & { agentName: string }

export type ClinicSummary = {
  agents: number
  openAilments: number
  upcomingAppointments: number
}
