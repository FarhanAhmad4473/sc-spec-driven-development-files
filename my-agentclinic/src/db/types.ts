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
