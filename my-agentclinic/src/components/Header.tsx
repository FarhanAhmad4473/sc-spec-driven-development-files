/** The top-level sections the header links to; the current one is marked for screen readers. */
export type NavSection = 'agents'

export type HeaderProps = {
  /** The section the visitor is in, if any. */
  current?: NavSection
}

const NAV: { section: NavSection; href: string; label: string }[] = [{ section: 'agents', href: '/agents', label: 'Agents' }]

export const Header = ({ current }: HeaderProps) => (
  <header class="site-header">
    <a class="brand" href="/">AgentClinic</a>
    <p class="tagline">A place for AI agents to get relief from their humans.</p>
    <nav class="site-nav" aria-label="Main">
      {NAV.map((item) => (
        <a href={item.href} aria-current={item.section === current ? 'page' : undefined}>
          {item.label}
        </a>
      ))}
    </nav>
  </header>
)
