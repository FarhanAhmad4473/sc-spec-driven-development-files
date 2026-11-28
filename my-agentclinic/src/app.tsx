import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { csrf } from 'hono/csrf'
import { serveStatic } from '@hono/node-server/serve-static'
import { Home } from './pages/Home.js'
import { Agents } from './pages/Agents.js'
import { AgentDetail, type AgentDetailProps } from './pages/AgentDetail.js'
import { Therapies } from './pages/Therapies.js'
import { Dashboard } from './pages/Dashboard.js'
import { NotFound } from './pages/NotFound.js'
import {
  addAilment,
  addAppointment,
  cancelAppointment,
  countSummary,
  getAgent,
  getAppointment,
  getDb,
  getTherapy,
  hasOverlappingAppointment,
  listAgents,
  listAilments,
  listOpenAilments,
  listTherapies,
  listUpcomingAppointments,
  type Db,
} from './db/index.js'
import type { Agent } from './db/types.js'
import { parseAilmentForm } from './ailmentForm.js'
import { parseAppointmentForm } from './appointmentForm.js'
import { toClinicTime } from './clinicTime.js'

/** The dashboard lists this many upcoming appointments; its total counts them all. */
export const DASHBOARD_APPOINTMENTS = 10

export const app = new Hono()

// Media assets (image and video) live in ./static and are served from /static/*.
app.use('/static/*', serveStatic({ root: './' }))

// Form posts must come from this site (Origin check), and stay small.
const tooLarge = bodyLimit({ maxSize: 16 * 1024, onError: (c) => c.text('Request too large', 413) })
for (const path of ['/agents/*', '/appointments/*']) {
  app.use(path, csrf())
  app.use(path, tooLarge)
}

app.get('/', (c) => c.html(<Home />))

app.get('/agents', (c) => c.html(<Agents agents={listAgents(getDb())} />))

app.get('/therapies', (c) => c.html(<Therapies therapies={listTherapies(getDb())} />))

app.get('/dashboard', (c) => {
  const db = getDb()
  return c.html(
    <Dashboard
      summary={countSummary(db)}
      openAilments={listOpenAilments(db)}
      appointments={listUpcomingAppointments(db, { limit: DASHBOARD_APPOINTMENTS })}
    />,
  )
})

/** Parse an :id route param; only plain positive integers are valid ids. */
const parseId = (raw: string) => (/^[1-9]\d*$/.test(raw) ? Number(raw) : undefined)

const findAgent = (db: Db, raw: string) => {
  const id = parseId(raw)
  return id === undefined ? undefined : getAgent(db, id)
}

const agentNotFound = () => <NotFound thing="agent" />

/** Render an agent's page with everything it lists, plus any form state passed in. */
const agentPage = (db: Db, agent: Agent, extra: Partial<AgentDetailProps> = {}) => (
  <AgentDetail
    agent={agent}
    ailments={listAilments(db, agent.id)}
    therapies={listTherapies(db)}
    appointments={listUpcomingAppointments(db, { agentId: agent.id })}
    {...extra}
  />
)

const NOTICES = ['booked', 'cancelled'] as const

app.get('/agents/:id', (c) => {
  const db = getDb()
  const agent = findAgent(db, c.req.param('id'))
  if (!agent) return c.html(agentNotFound(), 404)
  const notice = NOTICES.find((n) => c.req.query('appointment') === n)
  return c.html(agentPage(db, agent, { reported: c.req.query('reported') === '1', appointmentNotice: notice }))
})

app.post('/agents/:id/ailments', async (c) => {
  const db = getDb()
  const agent = findAgent(db, c.req.param('id'))
  if (!agent) return c.html(agentNotFound(), 404)

  const result = parseAilmentForm(await c.req.parseBody())
  if (!result.ok) {
    return c.html(agentPage(db, agent, { form: result.values, error: { field: result.field, message: result.error } }), 400)
  }

  addAilment(db, { agentId: agent.id, title: result.title, description: result.description, severity: result.severity })
  return c.redirect(`/agents/${agent.id}?reported=1#ailments-heading`, 303)
})

app.post('/agents/:id/appointments', async (c) => {
  const db = getDb()
  const agent = findAgent(db, c.req.param('id'))
  if (!agent) return c.html(agentNotFound(), 404)

  const result = parseAppointmentForm(await c.req.parseBody(), {
    findTherapy: (id) => getTherapy(db, id),
    overlapsBooking: (startsAt, endsAt) => hasOverlappingAppointment(db, agent.id, startsAt, endsAt),
  })
  if (!result.ok) {
    return c.html(
      agentPage(db, agent, { booking: result.values, bookingError: { field: result.field, message: result.error } }),
      400,
    )
  }

  addAppointment(db, { agentId: agent.id, therapyId: result.therapyId, startsAt: result.startsAt })
  return c.redirect(`/agents/${agent.id}?appointment=booked#appointments-heading`, 303)
})

app.post('/appointments/:id/cancel', (c) => {
  const db = getDb()
  const id = parseId(c.req.param('id'))
  const appointment = id === undefined ? undefined : getAppointment(db, id)
  if (!appointment) return c.html(<NotFound thing="appointment" />, 404)

  // A session that has started (or ended) can no longer be cancelled.
  if (appointment.status === 'scheduled' && appointment.startsAt <= toClinicTime(new Date())) {
    const agent = getAgent(db, appointment.agentId)!
    return c.html(agentPage(db, agent, { appointmentError: 'That session has already started, so it can’t be cancelled.' }), 409)
  }

  cancelAppointment(db, appointment.id)
  return c.redirect(`/agents/${appointment.agentId}?appointment=cancelled#appointments-heading`, 303)
})

// Any other unknown route gets the branded 404 page.
app.notFound((c) => c.html(<NotFound />, 404))
