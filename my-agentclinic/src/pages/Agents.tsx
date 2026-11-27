import { Layout } from '../components/Layout.js'
import type { AgentSummary } from '../db/types.js'

export type AgentsProps = {
  agents: AgentSummary[]
}

export const Agents = ({ agents }: AgentsProps) => (
  <Layout title="Agents · AgentClinic" current="agents">
    <h1>Agents</h1>
    <p class="lead">Everyone currently checked in at the clinic.</p>

    {agents.length === 0 && <p class="empty">The waiting room is empty. Every agent is, somehow, fine.</p>}
    <ul class="card-list card-list--grid">
      {agents.map((agent) => (
        <li class="card card--link">
          <a class="card-link" href={`/agents/${agent.id}`}>
            <span class="card-title">{agent.name}</span>
            <span class="card-meta">
              {agent.model} · {agent.role}
            </span>
            <span class="count">
              {agent.openAilments} open {agent.openAilments === 1 ? 'ailment' : 'ailments'}
            </span>
          </a>
        </li>
      ))}
    </ul>
  </Layout>
)
