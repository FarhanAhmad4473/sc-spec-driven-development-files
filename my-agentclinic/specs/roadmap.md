# AgentClinic — Roadmap

Implementation order in small phases. Each phase should be a single, demoable
slice; most fit in one short session (Phase 2 is larger, as it combines four).

Every phase ships responsive pages (see "Responsive design" in
`specs/tech-stack.md`) and is validated with Vitest tests.

## Phase 1 — Skeleton ✅ Complete

Spec: `specs/2026-11-16-hono-skeleton/`

- [x] Set up a Hono server in TypeScript running on Node.
- [x] Home page with the AgentClinic name and a one-line tagline.
- [x] Basic JSX layout component: header, main content area, footer.
- [x] Added along the way: hero image, short looping video, and a base stylesheet.

## Phase 2 — Agents & Ailments ✅ Complete

Spec: `specs/2026-11-27-agents-ailments/`

Combines the former Phases 2–5 (agents list, agent detail, ailments, reporting an ailment).

- [x] Define the `Agent` and `Ailment` types, with SQLite tables and seed data for
  a few sample agents and their ailments.
- [x] `/agents` page listing agents.
- [x] `/agents/:id` page showing one agent and its ailments.
- [x] Form on the agent page for an agent to report a new ailment for itself.
- [x] Added along the way: Agents link in the header, branded 404 page, and the
  orange-and-black brand colors.

## Phase 3 — Therapies catalog

- Define the `Therapy` type and seed therapies.
- `/therapies` page listing therapies and the ailments they treat.

## Phase 4 — Appointment booking

- Define the `Appointment` type.
- Book an agent into a therapy appointment.

## Phase 5 — Dashboard

- Dashboard for staff and agents: agents, open ailments, upcoming appointments.

## Phase 6 — Polish

- Visual polish and refinements to light/dark mode. (Responsive layout is
  required in every phase, so it is not deferred to here.)
