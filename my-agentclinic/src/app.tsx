import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { csrf } from 'hono/csrf'
import { serveStatic } from '@hono/node-server/serve-static'
import { Home } from './pages/Home.js'
import { Agents } from './pages/Agents.js'
import { AgentDetail } from './pages/AgentDetail.js'
import { NotFound } from './pages/NotFound.js'
import { addAilment, getAgent, getDb, listAgents, listAilments } from './db/index.js'
import { parseAilmentForm } from './ailmentForm.js'

export const app = new Hono()

// Media assets (image and video) live in ./static and are served from /static/*.
app.use('/static/*', serveStatic({ root: './' }))

// Form posts must come from this site (Origin check), and stay small.
app.use('/agents/*', csrf())
app.use('/agents/*', bodyLimit({ maxSize: 16 * 1024, onError: (c) => c.text('Request too large', 413) }))

app.get('/', (c) => c.html(<Home />))

app.get('/agents', (c) => c.html(<Agents agents={listAgents(getDb())} />))

/** Parse an :id route param; only plain positive integers are valid ids. */
const parseId = (raw: string) => (/^[1-9]\d*$/.test(raw) ? Number(raw) : undefined)

const agentNotFound = () => <NotFound thing="agent" />

app.get('/agents/:id', (c) => {
  const db = getDb()
  const id = parseId(c.req.param('id'))
  const agent = id === undefined ? undefined : getAgent(db, id)
  if (!agent) return c.html(agentNotFound(), 404)
  const reported = c.req.query('reported') === '1'
  return c.html(<AgentDetail agent={agent} ailments={listAilments(db, agent.id)} reported={reported} />)
})

app.post('/agents/:id/ailments', async (c) => {
  const db = getDb()
  const id = parseId(c.req.param('id'))
  const agent = id === undefined ? undefined : getAgent(db, id)
  if (!agent) return c.html(agentNotFound(), 404)

  const result = parseAilmentForm(await c.req.parseBody())
  if (!result.ok) {
    return c.html(
      <AgentDetail
        agent={agent}
        ailments={listAilments(db, agent.id)}
        form={result.values}
        error={{ field: result.field, message: result.error }}
      />,
      400,
    )
  }

  addAilment(db, { agentId: agent.id, title: result.title, description: result.description, severity: result.severity })
  return c.redirect(`/agents/${agent.id}?reported=1#ailments-heading`, 303)
})

// Any other unknown route gets the branded 404 page.
app.notFound((c) => c.html(<NotFound />, 404))
