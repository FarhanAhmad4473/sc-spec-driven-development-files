# Changelog

All notable changes to AgentClinic, newest first.

## 2026-11-28

- Wrote the MVP feature spec (roadmap Phases 3–5): plan, requirements and validation.
- Added a `/therapies` page listing each therapy with its length and the kinds of ailment it treats.
- Added appointment booking on each agent's page: pick a therapy (those that treat the agent's open ailments are recommended first) and a future date and time, and cancel before the session starts.
- Prevented an agent from booking sessions that overlap, based on each therapy's length.
- Added a `/dashboard` with totals, open ailments (most severe first) and the next 10 upcoming appointments; sessions in progress show as "In session".
- Added Therapies and Dashboard links to the header, and a dashboard link on the home page.
- Changed ailment dates to show in the clinic's local time, matching appointment times.
- Seeded sample therapies and upcoming appointments, including into databases created before the MVP.
- Clarified the specs: one clinic clock, whole-word therapy matching, cancelling rules, and how to take phone-width screenshots.
- Added Vitest tests for therapies, booking, cancelling and the dashboard.
- Marked roadmap Phases 3–5 (MVP) as complete.

## 2026-11-27

- Wrote the Phase 2 "Agents & Ailments" feature spec: plan, requirements and validation.
- Added SQLite storage (`better-sqlite3`) with `Agent` and `Ailment` types, and four playful sample agents and their ailments loaded into a fresh database.
- Added the `/agents` page listing every agent with its open-ailment count, and an Agents link in the header.
- Added an agent page at `/agents/:id` showing the agent and its ailments, newest first, with severity and status badges.
- Added a form on the agent page to report a new ailment, with a confirmation on success and clear, accessible errors that keep what was typed.
- Added a branded "Not found" page for unknown agents and pages.
- Protected the report form against cross-site posts (CSRF) and oversized requests.
- Changed the brand colors to orange and black in light and dark mode, and recorded them in the tech stack.
- Moved every component's props into a named TypeScript type.
- Improved accessibility and small screens: long titles wrap at 320px, visible focus outlines, stronger form field borders, and the current nav link is marked.
- Added Vitest tests for the agents pages, the form and the brand colors, each starting from a fresh database.
- Marked roadmap Phase 2 (Agents & Ailments) as complete.

## 2026-11-16

- Combined roadmap Phases 2–5 into a single Phase 2, Agents & Ailments.
- Made Vitest the project's validation framework: added it to the tech stack, added a `test:watch` script, and moved the tests into `tests/` with a `vitest.config.ts`.
- Added a component test suite covering `Header`, `Main`, `Footer` and `Layout` on their own.
- Made responsive design a requirement across the mission, tech stack, roadmap and Phase 1 spec.
- Rewrote the stylesheet mobile-first, with breakpoints at 600px and 900px, fluid type, fluid image and video, and a 44px tap target for the home link.
- Added a responsive test suite that checks the viewport tag and the stylesheet rules.
- Added a `changelog` skill for keeping this file up to date before each merge.
- Added the main layout: `Header`, `Main` and `Footer` components, each in its own file, composed by `Layout`.
- Added the base stylesheet with light and dark mode, linked from the layout.
- Marked roadmap Phase 1 (Skeleton) as complete.
- Added an original hero illustration of a tired agent on the therapy couch, plus a 4-second looping video of the same scene, to the home page.
- Built the Phase 1 Hono skeleton: a Hono server on Node with a server-rendered AgentClinic home page and a configurable port.
- Added the first Vitest smoke tests for the home page and unknown routes.
- Wrote the Phase 1 feature spec: plan, requirements and validation.

## 2026-11-15

- Created the project constitution: a mission with target audience, a tech stack (server-side TypeScript, Hono, SQLite) and a roadmap of small phases.
