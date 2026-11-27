import { describe, expect, it } from 'vitest'
import { app } from '../src/app.js'
import { getDb, listAgents, openDb } from '../src/db/index.js'
import { SEED_AGENTS } from '../src/db/seed.js'
import { seed } from '../src/db/seed.js'

const html = async (path: string) => (await app.request(path)).text()

const post = (path: string, fields: Record<string, string>) =>
  app.request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(fields).toString(),
  })

const agentByName = (name: string) => {
  const agent = listAgents(getDb()).find((a) => a.name === name)
  if (!agent) throw new Error(`seed agent ${name} missing`)
  return agent
}

describe('data layer', () => {
  it('starts with the seeded agents and ailments', () => {
    const db = openDb(':memory:')
    const agents = db.prepare('SELECT COUNT(*) AS n FROM agents').get() as { n: number }
    const ailments = db.prepare('SELECT COUNT(*) AS n FROM ailments').get() as { n: number }
    expect(agents.n).toBe(SEED_AGENTS.length)
    expect(ailments.n).toBe(SEED_AGENTS.reduce((n, a) => n + a.ailments.length, 0))
  })

  it('does not seed twice', () => {
    const db = openDb(':memory:')
    seed(db)
    const agents = db.prepare('SELECT COUNT(*) AS n FROM agents').get() as { n: number }
    expect(agents.n).toBe(SEED_AGENTS.length)
  })
})

describe('GET /agents', () => {
  it('returns an HTML page', async () => {
    const res = await app.request('/agents')
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toMatch(/^text\/html/)
  })

  it('lists every seeded agent with a link and open-ailment count', async () => {
    const body = await html('/agents')
    for (const seedAgent of SEED_AGENTS) {
      const agent = agentByName(seedAgent.name)
      expect(body).toContain(`href="/agents/${agent.id}"`)
      expect(body).toContain(seedAgent.name)
    }
    const pete = agentByName('Pixel Pete')
    expect(pete.openAilments).toBe(1)
    expect(body).toContain('1 open ailment<')
  })

  it('renders inside the layout, with an Agents link in the header', async () => {
    const body = await html('/agents')
    expect(body).toContain('<meta name="viewport" content="width=device-width, initial-scale=1"/>')
    expect(body).toContain('href="/static/styles.css"')
    expect(body).toMatch(/<header[^>]*>[\s\S]*<a href="\/agents">Agents<\/a>[\s\S]*<\/header>/)
  })
})

describe('GET /agents/:id', () => {
  it("shows the agent and only its own ailments, newest first", async () => {
    const linty = agentByName('Linty McLintface')
    const body = await html(`/agents/${linty.id}`)
    expect(body).toContain(`<h1>Linty McLintface</h1>`)
    expect(body).toContain('CodeHelper 7B')
    expect(body).toContain('Pull request reviewer')
    expect(body).toContain('severity-moderate')
    expect(body).toContain('status-open')

    const newer = body.indexOf('Contradictory instructions')
    const older = body.indexOf('Tabs vs. spaces trauma')
    expect(newer).toBeGreaterThan(-1)
    expect(newer).toBeLessThan(older)
    expect(body).not.toContain('Endless context window')
  })

  it('shows a friendly message for an agent with no ailments', async () => {
    const ada = agentByName('Ada Overtime')
    expect(await html(`/agents/${ada.id}`)).toContain('No ailments reported')
  })

  it('returns 404 for an unknown or non-numeric id', async () => {
    expect((await app.request('/agents/9999')).status).toBe(404)
    expect((await app.request('/agents/abc')).status).toBe(404)
    expect((await app.request('/agents/1.5')).status).toBe(404)
  })

  it('has a report form posting title, description and severity', async () => {
    const agent = agentByName('Claudette')
    const body = await html(`/agents/${agent.id}`)
    expect(body).toMatch(new RegExp(`<form[^>]*method="post"[^>]*action="/agents/${agent.id}/ailments"`))
    expect(body).toMatch(/<input[^>]*name="title"/)
    expect(body).toMatch(/<textarea[^>]*name="description"/)
    expect(body).toMatch(/<select[^>]*name="severity"/)
    for (const s of ['mild', 'moderate', 'severe']) expect(body).toContain(`value="${s}"`)
  })
})

describe('POST /agents/:id/ailments', () => {
  it('saves a valid ailment as open and redirects to the agent page', async () => {
    const before = agentByName('Pixel Pete')
    const res = await post(`/agents/${before.id}/ailments`, {
      title: 'Asked for "one more tiny tweak"',
      description: 'It was not tiny.',
      severity: 'severe',
    })
    expect(res.status).toBe(303)
    expect(res.headers.get('location')).toBe(`/agents/${before.id}`)

    const body = await html(`/agents/${before.id}`)
    const list = body.slice(body.indexOf('ailments-heading'), body.indexOf('report-heading'))
    const firstTitle = list.match(/<span class="card-title">([^<]*)<\/span>/)?.[1]
    expect(firstTitle).toBe('Asked for &quot;one more tiny tweak&quot;')
    expect(list.indexOf('status-open')).toBeGreaterThan(-1)

    expect(agentByName('Pixel Pete').openAilments).toBe(before.openAilments + 1)
  })

  it.each([
    ['an empty title', { title: '   ', description: '', severity: 'mild' }],
    ['a title over 100 characters', { title: 'x'.repeat(101), description: '', severity: 'mild' }],
    ['a description over 1000 characters', { title: 'Long', description: 'y'.repeat(1001), severity: 'mild' }],
    ['an unknown severity', { title: 'Odd', description: '', severity: 'apocalyptic' }],
  ])('rejects %s with 400 and saves nothing', async (_label, fields) => {
    const agent = agentByName('Claudette')
    const count = () =>
      (getDb().prepare('SELECT COUNT(*) AS n FROM ailments WHERE agent_id = ?').get(agent.id) as { n: number }).n
    const before = count()

    const res = await post(`/agents/${agent.id}/ailments`, fields)
    expect(res.status).toBe(400)
    expect(await res.text()).toContain('class="form-error"')
    expect(count()).toBe(before)
  })

  it('keeps the submitted values in the form after an error', async () => {
    const agent = agentByName('Claudette')
    const res = await post(`/agents/${agent.id}/ailments`, { title: 'Kept title', description: 'Kept text', severity: 'oops' })
    const body = await res.text()
    expect(body).toContain('value="Kept title"')
    expect(body).toContain('Kept text</textarea>')
  })

  it('returns 404 when the agent does not exist', async () => {
    const res = await post('/agents/9999/ailments', { title: 'Lost', description: '', severity: 'mild' })
    expect(res.status).toBe(404)
  })

  it('escapes submitted HTML', async () => {
    const agent = agentByName('Ada Overtime')
    await post(`/agents/${agent.id}/ailments`, { title: '<script>alert(1)</script>', description: '', severity: 'mild' })
    const body = await html(`/agents/${agent.id}`)
    expect(body).not.toContain('<script>alert(1)</script>')
    expect(body).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
  })
})

describe('responsive form styles', () => {
  it('gives form controls a 44px minimum tap height', async () => {
    const css = await html('/static/styles.css')
    expect(css).toContain('--tap: 44px')
    expect(css).toMatch(/\.form button\s*\{[^}]*min-height: var\(--tap\)/)
  })
})
