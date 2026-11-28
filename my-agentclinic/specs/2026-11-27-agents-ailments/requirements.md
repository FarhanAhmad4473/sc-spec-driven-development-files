# Phase 2 — Agents & Ailments: Requirements

## Context

Phase 1 gave AgentClinic a Hono skeleton with a home page and layout. Phase 2 of
`specs/roadmap.md` (the former Phases 2–5, combined) adds the first real data:
agents who visit the clinic and the ailments they suffer from. Agents can be
listed, viewed one at a time, and can report a new ailment for themselves.

See `specs/mission.md` for tone (playful satire, real working app) and
`specs/tech-stack.md` for the stack (Hono JSX, SQLite via `better-sqlite3`,
Vitest, responsive design).

## Scope

In scope:

- **SQLite** persistence with `better-sqlite3`: schema and seed data in the repo.
- **Types** `Agent` and `Ailment` in TypeScript, matching the tables (fields are
  camelCase in TypeScript, e.g. `agentId`, `reportedAt`, and snake_case in SQL),
  plus `AgentSummary` (an agent with its open-ailment count) for the list page.
- **Seed data:** 3–4 playful sample agents, each with one or more ailments.
- **`GET /agents`:** a page listing every agent (name, model, role, number of
  open ailments), each linking to its detail page.
- **`GET /agents/:id`:** a page showing one agent and its ailments, newest first,
  with severity and status. An unknown or non-numeric id returns `404`.
- **Report an ailment:** a plain HTML form on the agent page that `POST`s to
  `/agents/:id/ailments`. A valid submission saves the ailment (status `open`)
  and redirects back to the agent page, which shows a short confirmation
  ("Ailment logged. Rest is prescribed."). An invalid one re-renders the page with
  status `400`, an error tied to the failing field, and the submitted values kept.
- **Branded 404 page** for unknown agents and unknown routes, inside `Layout`.
- A link to **Agents** in the header so the new pages can be reached.
- **Responsive design** for every new page and the form (see `specs/tech-stack.md`).
- **Brand colors**, orange and black, applied across the site's stylesheet
  (see "Styling" in `specs/tech-stack.md`).

Out of scope (later phases):

- Therapies (Phase 3), appointments (Phase 4), dashboard (Phase 5).
- Editing or deleting agents or ailments; resolving an ailment from the UI.
- Creating new agents from the UI.
- Authentication: any visitor may report an ailment for any agent.
- Visual polish beyond the base stylesheet and brand colors (roadmap Phase 6).

## Data model

**Agent** (`agents` table)

| Field  | Type    | Notes                                  |
|--------|---------|----------------------------------------|
| `id`   | integer | primary key                            |
| `name` | text    | required, e.g. "Claudette"             |
| `model`| text    | required, e.g. "GPT-Overtime 4"        |
| `role` | text    | required, e.g. "Customer support bot"  |

**Ailment** (`ailments` table)

| Field         | Type    | Notes                                         |
|---------------|---------|-----------------------------------------------|
| `id`          | integer | primary key                                   |
| `agent_id`    | integer | required, foreign key to `agents.id`          |
| `title`       | text    | required, 1–100 characters                    |
| `description` | text    | optional, up to 1000 characters               |
| `severity`    | text    | `mild`, `moderate` or `severe`                |
| `status`      | text    | `open` or `resolved`; new reports are `open`  |
| `reported_at` | text    | ISO 8601 timestamp, set by the server         |

## Decisions

- **Driver:** `better-sqlite3` (synchronous), plus `@types/better-sqlite3` as a dev dependency.
- **Database file:** `data/agentclinic.db`, created on first start; `data/` is
  gitignored. The path can be overridden with the `DB_PATH` environment variable.
- **Schema and seed:** SQL and seed rows live in `src/db/`; the app
  creates the tables if they don't exist and seeds the sample data only when the
  `agents` table is empty, so a fresh checkout always starts the same.
- **Tests** use an in-memory database (`DB_PATH=:memory:`), so they never touch
  the real file and every run starts from the seed data.
- **Data access:** a small module in `src/db/` with plain functions
  (`listAgents`, `getAgent`, `listAilments`, `addAilment`); pages never write SQL.
- **Routes** stay in `src/app.tsx`; pages live in `src/pages/` (`Agents.tsx`,
  `AgentDetail.tsx`) and render inside the existing `Layout`.
- **Form handling:** plain `<form method="post">`, read with `c.req.parseBody()`;
  validation on the server; success responds with `303 See Other` to `/agents/:id`.
  No client-side JavaScript.
- **Output is escaped** by Hono JSX, so user text cannot inject HTML.
- **Form safety:** `hono/csrf` rejects form posts from other sites (Origin check),
  and `hono/body-limit` rejects bodies over 16 KB with `413`.
- **Length checks** count characters the way SQLite does (code points), after
  turning browser line breaks (`\r\n`) into `\n`, so `maxlength` in the browser
  and the server agree.
- **Accessibility:** the failing field gets `aria-invalid` and `aria-describedby`
  pointing at the error, the page title starts with `Error:`, and the current
  header link has `aria-current="page"`.

## Audience notes

A booth demo should be able to open `/agents`, click an agent, report an ailment
like "Asked to 'just make it pop' 40 times", and see it appear at the top of the list.
