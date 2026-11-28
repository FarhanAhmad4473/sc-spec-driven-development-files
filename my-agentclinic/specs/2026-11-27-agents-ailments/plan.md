# Phase 2 — Agents & Ailments: Plan

Work through the task groups in order. Check off each task as it is done.

## 1. SQLite setup, schema and seed data

- [x] 1.1 Add `better-sqlite3` (runtime) and `@types/better-sqlite3` (dev).
- [x] 1.2 Add `data/` to `.gitignore`.
- [x] 1.3 Define the `Agent`, `Ailment`, `Severity` and `AilmentStatus` types in `src/db/types.ts`.
- [x] 1.4 Create the `agents` and `ailments` tables (with `CHECK` constraints for
      `severity` and `status` and a foreign key from `ailments.agent_id`).
- [x] 1.5 Seed 3–4 playful agents and their ailments, only when `agents` is empty.
- [x] 1.6 Open the database from `DB_PATH` (default `data/agentclinic.db`,
      creating `data/` if needed); set `DB_PATH=:memory:` for Vitest in `vitest.config.ts`.
- [x] 1.7 Add data-access functions in `src/db/`: `listAgents` (with open-ailment
      count), `getAgent`, `listAilments` (newest first) and `addAilment`.

## 2. `/agents` list page

- [x] 2.1 Create `src/pages/Agents.tsx`: a heading and a list of agents showing
      name, model, role and open-ailment count, each linking to `/agents/:id`.
- [x] 2.2 Wire `GET /agents` in `src/app.tsx`.
- [x] 2.3 Add an **Agents** link to the header navigation.

## 3. `/agents/:id` detail page

- [x] 3.1 Create `src/pages/AgentDetail.tsx`: the agent's name, model and role,
      and its ailments (title, description, severity, status, reported date), newest first.
- [x] 3.2 Show a friendly message when the agent has no ailments.
- [x] 3.3 Wire `GET /agents/:id`; return `404` for an unknown or non-numeric id.

## 4. Report-an-ailment form

- [x] 4.1 Add a form to `AgentDetail.tsx` with `title` (required), `description`
      and `severity` (select: mild, moderate, severe), posting to `/agents/:id/ailments`.
- [x] 4.2 Wire `POST /agents/:id/ailments`: validate, save with status `open` and
      the current time, then respond `303` to `/agents/:id`.
- [x] 4.3 On invalid input, re-render the agent page with status `400`, an error
      message and the submitted values kept in the form.
- [x] 4.4 Return `404` when posting to an unknown agent.

## 5. Responsive styles, tests and validation

- [x] 5.1 Style the agent list, ailment list, severity labels and form in
      `static/styles.css`, mobile first; inputs and buttons at least `44px` high.
- [x] 5.2 Add `tests/agents.test.ts` covering every check in `validation.md`.
- [x] 5.3 Run `npm run typecheck` and `npm test`; fix anything that fails.
- [x] 5.4 Check `/agents` and an agent page at `375px` and `1280px` wide.
- [x] 5.5 Apply the orange-and-black brand colors to the stylesheet's light and dark
      color tokens, and record them in `specs/tech-stack.md`.
- [x] 5.6 Mark Phase 2 complete in `specs/roadmap.md` and link this spec.

## 6. Deep-review fixes

Three review passes (correctness, spec vs. code, UX and accessibility) found these.

- [x] 6.1 Normalize `\r\n` and count code points in form validation.
- [x] 6.2 Add CSRF protection (`hono/csrf`) and a 16 KB body limit (`hono/body-limit`).
- [x] 6.3 Tie the form error to its field (`aria-invalid`, `aria-describedby`, autofocus, `Error:` title).
- [x] 6.4 Show a confirmation after a successful report.
- [x] 6.5 Add `aria-current` to the header nav and a branded 404 page.
- [x] 6.6 Wrap long titles at 320px; 3:1 field borders; visible focus outlines; replace `:has()` with classes.
- [x] 6.7 Give each test a fresh in-memory database and make the tests check what `validation.md` claims.
