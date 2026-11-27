import { describe, expect, it } from 'vitest'
import { app } from '../src/app.js'

describe('brand colors (orange and black)', () => {
  it('uses orange accents on a light background in light mode', async () => {
    const css = await (await app.request('/static/styles.css')).text()
    const light = css.slice(0, css.indexOf('@media (prefers-color-scheme: dark)'))
    expect(light).toContain('--brand: #d9480f')
    expect(light).toContain('--accent: #c2410c')
    expect(light).toContain('--text: #111111')
  })

  it('uses a black background with orange accents in dark mode', async () => {
    const css = await (await app.request('/static/styles.css')).text()
    const dark = css.match(/@media \(prefers-color-scheme: dark\) \{\s*:root \{[^}]*\}/)?.[0] ?? ''
    expect(dark).toContain('--bg: #0d0d0d')
    expect(dark).toContain('--accent: #ff8a3d')
    expect(dark).toContain('--brand: #ff7a1a')
  })
})
