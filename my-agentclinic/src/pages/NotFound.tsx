import { Layout } from '../components/Layout.js'

export type NotFoundProps = {
  /** What the visitor was looking for, e.g. "agent". */
  thing?: string
}

export const NotFound = ({ thing = 'page' }: NotFoundProps) => (
  <Layout title="Not found · AgentClinic">
    <h1>Not found</h1>
    <p class="lead">We couldn't find that {thing}. It may have checked out early.</p>
    <p>
      <a href="/agents">See all agents</a> or <a href="/">go back home</a>.
    </p>
  </Layout>
)
