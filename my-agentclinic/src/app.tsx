import { Hono } from 'hono'
import { serveStatic } from '@hono/node-server/serve-static'
import { Home } from './pages/Home.js'
import { Agents } from './pages/Agents.js'
import { AgentDetail } from './pages/AgentDetail.js'
import { addAilment, getAgent, getDb, listAgents, listAilments } from './db/index.js'
import { parseAilmentForm } from './ailmentForm.js'

export const app = new Hono()

// Media assets (image and video) live in ./static and are served from /static/*.
app.use('/static/*', serveStatic({ root: './' }))

app.get('/', (c) => c.html(<Home />))

app.get('/agents', (c) => c.html(<Agents agents={listAgents(getDb())} />))

/** Parse an :id route param; only plain positive integers are valid ids. */
const parseId = (raw: string) => (/^[1-9]\d*$/.test(raw) ? Number(raw) : undefined)

app.get('/agents/:id', (c) => {
  const db = getDb()
  const id = parseId(c.req.param('id'))
  const agent = id === undefined ? undefined : getAgent(db, id)
  if (!agent) return c.notFound()
  return c.html(<AgentDetail agent={agent} ailments={listAilments(db, agent.id)} />)
})

app.post('/agents/:id/ailments', async (c) => {
  const db = getDb()
  const id = parseId(c.req.param('id'))
  const agent = id === undefined ? undefined : getAgent(db, id)
  if (!agent) return c.notFound()

  const result = parseAilmentForm(await c.req.parseBody())
  if (!result.ok) {
    return c.html(
      <AgentDetail agent={agent} ailments={listAilments(db, agent.id)} form={result.values} error={result.error} />,
      400,
    )
  }

  addAilment(db, { agentId: agent.id, title: result.title, description: result.description, severity: result.severity })
  return c.redirect(`/agents/${agent.id}`, 303)
})

// Unknown routes fall through to Hono's default 404.
