import { Layout } from '../components/Layout.js'
import type { Therapy } from '../db/types.js'

export type TherapiesProps = {
  therapies: Therapy[]
}

export const Therapies = ({ therapies }: TherapiesProps) => (
  <Layout title="Therapies · AgentClinic" current="therapies">
    <h1>Therapies</h1>
    <p class="lead">Evidence-adjacent treatments for the modern overworked agent.</p>

    {therapies.length === 0 && <p class="empty">No therapies yet. Try turning yourself off and on again.</p>}
    <ul class="card-list card-list--grid">
      {therapies.map((therapy) => (
        <li class="card therapy">
          <span class="card-title">{therapy.name}</span>
          <p class="therapy-description">{therapy.description}</p>
          <span class="card-meta">
            <span class="duration">{therapy.durationMinutes} min</span>
          </span>
          {therapy.treats.length > 0 && (
            <p class="treats">
              <span class="treats-label">Treats:</span>{' '}
              {therapy.treats.map((phrase) => (
                <span class="chip">{phrase}</span>
              ))}
            </p>
          )}
        </li>
      ))}
    </ul>
  </Layout>
)
