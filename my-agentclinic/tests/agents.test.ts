import { beforeEach, describe, expect, it } from 'vitest'
import { app } from '../src/app.js'
import { getDb, listAgents, openDb, setDb } from '../src/db/index.js'
import { SEED_AGENTS } from '../src/db/seed.js'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// Every test starts from a fresh in-memory database with only the seed data.
beforeEach(() => setDb(openDb(':memory:')))

const html = async (path: string) => (await app.request(path)).text()

/** Submit the report form the way a browser on this site would (same Origin). */
const post = (path: string, fields: Record<string, string>, origin = 'http://localhost') =>
  app.request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: origin },
    body: new URLSearchParams(fields).toString(),
  })

const agentByName = (name: string) => {
  const agent = listAgents(getDb()).find((a) => a.name === name)
  if (!agent) throw new Error(`seed agent ${name} missing`)
  return agent
}

const ailmentCount = (agentId: number) =>
  (getDb().prepare('SELECT COUNT(*) AS n FROM ailments WHERE agent_id = ?').get(agentId) as { n: number }).n

/** The HTML of the <li> cards in the ailment list on an agent page. */
const ailmentCards = (body: string) => {
  const list = body.slice(body.indexOf('id="ailments-heading"'), body.indexOf('id="report-heading"'))
  return list.match(/<li class="card ailment">[\s\S]*?<\/li>/g) ?? []
}

const openCountText = (n: number) => `${n} open ${n === 1 ? 'ailment' : 'ailments'}`

describe('data layer', () => {
  it('starts with the seeded agents and ailments', () => {
    const db = getDb()
    const agents = db.prepare('SELECT COUNT(*) AS n FROM agents').get() as { n: number }
    const ailments = db.prepare('SELECT COUNT(*) AS n FROM ailments').get() as { n: number }
    expect(agents.n).toBe(SEED_AGENTS.length)
    expect(ailments.n).toBe(SEED_AGENTS.reduce((n, a) => n + a.ailments.length, 0))
  })

  it('does not seed again when it reopens a database that already has agents', () => {
    const dir = mkdtempSync(join(tmpdir(), 'agentclinic-'))
    try {
      const file = join(dir, 'test.db')
      openDb(file).close()
      const db = openDb(file)
      const agents = db.prepare('SELECT COUNT(*) AS n FROM agents').get() as { n: number }
      db.close()
      expect(agents.n).toBe(SEED_AGENTS.length)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('GET /agents', () => {
  it('returns an HTML page', async () => {
    const res = await app.request('/agents')
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toMatch(/^text\/html/)
  })

  it("lists every seeded agent with a link and its open-ailment count", async () => {
    const body = await html('/agents')
    for (const seedAgent of SEED_AGENTS) {
      const agent = agentByName(seedAgent.name)
      const open = seedAgent.ailments.filter((a) => a.status === 'open').length
      const card = body.match(new RegExp(`<a class="card-link" href="/agents/${agent.id}">[\\s\\S]*?</a>`))?.[0] ?? ''
      expect(card).toContain(seedAgent.name)
      expect(card).toContain(`${openCountText(open)}<`)
    }
  })

  it('renders inside the layout, with Agents marked as the current nav link', async () => {
    const body = await html('/agents')
    expect(body).toContain('<meta name="viewport" content="width=device-width, initial-scale=1"/>')
    expect(body).toContain('href="/static/styles.css"')
    expect(body).toMatch(/<header[^>]*>[\s\S]*<a href="\/agents" aria-current="page">Agents<\/a>[\s\S]*<\/header>/)
  })
})

describe('GET /agents/:id', () => {
  it('shows the agent and only its own ailments, newest first', async () => {
    const linty = agentByName('Linty McLintface')
    const body = await html(`/agents/${linty.id}`)
    expect(body).toContain('<h1>Linty McLintface</h1>')
    expect(body).toContain('CodeHelper 7B')
    expect(body).toContain('Pull request reviewer')

    const cards = ailmentCards(body)
    expect(cards).toHaveLength(2)
    expect(cards[0]).toContain('Contradictory instructions')
    expect(cards[0]).toContain('severity-moderate')
    expect(cards[0]).toContain('status-open')
    expect(cards[1]).toContain('Tabs vs. spaces trauma')
    expect(body).not.toContain('Endless context window')
  })

  it('renders inside the layout', async () => {
    const body = await html(`/agents/${agentByName('Claudette').id}`)
    expect(body).toContain('<meta name="viewport" content="width=device-width, initial-scale=1"/>')
    expect(body).toContain('href="/static/styles.css"')
  })

  it('shows a friendly message for an agent with no ailments', async () => {
    const ada = agentByName('Ada Overtime')
    expect(await html(`/agents/${ada.id}`)).toContain('No ailments reported')
  })

  it('returns a branded 404 for an unknown or non-numeric id', async () => {
    for (const path of ['/agents/9999', '/agents/abc', '/agents/1.5']) {
      const res = await app.request(path)
      expect(res.status).toBe(404)
      const body = await res.text()
      expect(body).toContain('<h1>Not found</h1>')
      expect(body).toContain('href="/static/styles.css"')
    }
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
  it('saves a valid ailment as open, redirects, and shows it first with a confirmation', async () => {
    const pete = agentByName('Pixel Pete')
    const res = await post(`/agents/${pete.id}/ailments`, {
      title: 'Asked for "one more tiny tweak"',
      description: 'It was not tiny.',
      severity: 'severe',
    })
    expect(res.status).toBe(303)
    const location = res.headers.get('location') ?? ''
    expect(location.startsWith(`/agents/${pete.id}`)).toBe(true)

    const body = await html(location)
    expect(body).toContain('role="status"')
    const first = ailmentCards(body)[0]
    expect(first).toContain('Asked for &quot;one more tiny tweak&quot;')
    expect(first).toContain('status-open')
    expect(first).toContain('severity-severe')

    // The /agents page count goes up by one (Pete starts with 1 open ailment).
    const list = await html('/agents')
    const card = list.match(new RegExp(`<a class="card-link" href="/agents/${pete.id}">[\\s\\S]*?</a>`))?.[0] ?? ''
    expect(card).toContain(`${openCountText(2)}<`)
  })

  it.each([
    ['an empty title', 'title', { title: '   ', description: '', severity: 'mild' }],
    ['a title over 100 characters', 'title', { title: 'x'.repeat(101), description: '', severity: 'mild' }],
    ['a description over 1000 characters', 'description', { title: 'Long', description: 'y'.repeat(1001), severity: 'mild' }],
    ['an unknown severity', 'severity', { title: 'Odd', description: '', severity: 'apocalyptic' }],
  ])('rejects %s with 400, flags the field, and saves nothing', async (_label, field, fields) => {
    const agent = agentByName('Claudette')
    const before = ailmentCount(agent.id)

    const res = await post(`/agents/${agent.id}/ailments`, fields)
    expect(res.status).toBe(400)
    const body = await res.text()
    expect(body).toContain('id="form-error"')
    expect(body).toMatch(/<title>Error: /)
    expect(body).toMatch(new RegExp(`name="${field}"[^>]*aria-invalid="true" aria-describedby="form-error"`))
    expect(ailmentCount(agent.id)).toBe(before)
  })

  it('counts browser line breaks (\\r\\n) as one character', async () => {
    const agent = agentByName('Claudette')
    const description = Array.from({ length: 100 }, () => 'x'.repeat(9)).join('\r\n') // 999 chars once normalized
    const res = await post(`/agents/${agent.id}/ailments`, { title: 'Many lines', description, severity: 'mild' })
    expect(res.status).toBe(303)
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

  it('rejects a form posted from another site (CSRF)', async () => {
    const agent = agentByName('Claudette')
    const before = ailmentCount(agent.id)
    const res = await post(`/agents/${agent.id}/ailments`, { title: 'Sneaky', description: '', severity: 'mild' }, 'https://evil.example')
    expect(res.status).toBe(403)
    expect(ailmentCount(agent.id)).toBe(before)
  })

  it('rejects an oversized request body', async () => {
    const agent = agentByName('Claudette')
    const res = await post(`/agents/${agent.id}/ailments`, { title: 'Big', description: 'z'.repeat(20_000), severity: 'mild' })
    expect(res.status).toBe(413)
  })

  it('escapes submitted HTML', async () => {
    const agent = agentByName('Ada Overtime')
    await post(`/agents/${agent.id}/ailments`, { title: '<script>alert(1)</script>', description: '', severity: 'mild' })
    const body = await html(`/agents/${agent.id}`)
    expect(body).not.toContain('<script>alert(1)</script>')
    expect(body).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
  })
})

describe('responsive styles', () => {
  it('gives form inputs, selects and buttons a 44px minimum tap height', async () => {
    const css = await html('/static/styles.css')
    expect(css).toContain('--tap: 44px')
    expect(css).toMatch(/\.form input,\s*\.form textarea,\s*\.form select,\s*\.form button\s*\{[^}]*min-height: var\(--tap\)/)
  })

  it('lets long titles wrap instead of scrolling the page sideways', async () => {
    const css = await html('/static/styles.css')
    expect(css).toContain('grid-template-columns: minmax(0, 1fr)')
    expect(css).toMatch(/\.card-title \{[^}]*overflow-wrap: anywhere/)
  })
})
