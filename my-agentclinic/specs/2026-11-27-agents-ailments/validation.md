# Phase 2 — Agents & Ailments: Validation

The phase can be merged when all of the following pass.

## 1. Type check

- `npm run typecheck` exits with no errors.

## 2. Automated tests

`npm test` passes, using an in-memory database seeded with the sample data, with
tests that call `app.request()` directly:

**Agents list**

- `GET /agents` returns `200` and `text/html`.
- It lists every seeded agent by name, each linking to `/agents/:id`.
- It shows each agent's open-ailment count.
- The header contains a link to `/agents`, marked `aria-current="page"` on the agents pages.

**Agent detail**

- `GET /agents/:id` for a seeded agent returns `200` and shows its name, model and role.
- It lists that agent's ailments with title, severity and status, newest first,
  and does not show other agents' ailments.
- `GET /agents/9999` and `GET /agents/abc` return `404` with the branded "Not found" page.

**Report an ailment**

- The agent page contains a form that posts to `/agents/:id/ailments` with
  `title`, `description` and `severity` fields.
- A valid `POST` returns `303` with `Location: /agents/:id`; the new ailment then
  appears first on the agent page with status `open` and a confirmation message,
  and the open-ailment count on `/agents` goes up by one.
- A `POST` with an empty title, a title over 100 characters, a description over
  1000 characters, or an unknown severity returns `400`, shows an error, marks the
  failing field `aria-invalid`, and saves nothing. The submitted values stay in the form.
- Line breaks sent as `\r\n` count as one character.
- A form posted with another site's `Origin` returns `403`; a body over 16 KB returns `413`.
- A `POST` to an unknown agent returns `404`.
- Submitted text such as `<script>` is shown escaped, not run as HTML.

**Data layer**

- The database starts with the seeded agents and ailments; seeding does not run
  twice when the app opens a database that already has agents.

**Responsive**

- `/agents` and `/agents/:id` render inside `Layout` (viewport meta tag and stylesheet).
- `styles.css` gives form inputs, selects and buttons a minimum height of `44px`.
- Long unbroken titles wrap (`minmax(0, 1fr)` grid track, `overflow-wrap: anywhere`).

**Brand**

- `styles.css` uses the orange-and-black brand colors from `specs/tech-stack.md`
  for light and dark mode (`tests/brand.test.ts`).

## Definition of done

- Every task in `plan.md` is checked off.
- Both checks above pass on a clean `npm install`.
- `npm run dev` creates `data/agentclinic.db` with seed data, and the file is not tracked by git.
- In a browser, a booth demo can go Home → Agents → an agent → report an ailment →
  see it at the top of the list.
- At `375px` and `1280px` wide (checked with headless Chrome screenshots in light and dark mode), `/agents` and an agent page have no horizontal
  scrolling, the form is easy to use, and the text is readable.
- No out-of-scope work (therapies, appointments, dashboard, editing or deleting) has been added.
