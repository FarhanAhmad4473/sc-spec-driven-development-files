import type { Child } from 'hono/jsx'
import { raw } from 'hono/html'
import { Header } from './Header.js'
import { Main } from './Main.js'
import { Footer } from './Footer.js'

export type LayoutProps = {
  /** Text for the page's <title>. */
  title: string
  children?: Child
}

export const Layout = ({ title, children }: LayoutProps) => (
  <>
    {raw('<!doctype html>')}
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{title}</title>
        <link rel="stylesheet" href="/static/styles.css" />
      </head>
      <body>
        <Header />
        <Main>{children}</Main>
        <Footer />
      </body>
    </html>
  </>
)
