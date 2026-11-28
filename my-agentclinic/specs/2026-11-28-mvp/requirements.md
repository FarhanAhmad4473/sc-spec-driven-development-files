# MVP — Therapies, Appointments & Dashboard: Requirements

## Context

Phases 1 and 2 gave AgentClinic a Hono skeleton and agents who can report
ailments. The MVP finishes what `specs/mission.md` promises: agents and staff can
see agents, ailments, **therapies** and **appointments**, book a therapy simply,
and use a **dashboard**. It combines roadmap Phases 3 (Therapies catalog),
4 (Appointment booking) and 5 (Dashboard). Phase 6 (Polish) stays after the MVP.

See `specs/mission.md` for tone (playful satire, real working app),
`specs/tech-stack.md` for the stack (Hono JSX, SQLite via `better-sqlite3`,
Vitest, responsive design, orange-and-black brand), and
`specs/2026-11-27-agents-ailments/` for the patterns this work follows.

## Scope

In scope:

- **Therapies catalog**
  - `Therapy` type and `therapies` table with seed data (5–6 playful therapies).
  - Each therapy lists the kinds of ailment it **treats** (short phrases such as
    "context window" or "make it pop").
  - `GET /therapies`: a page listing every therapy with its name, description,
    duration and the ailments it treats.
- **Appointment booking**
  - `Appointment` type and `appointments` table, with a few seeded upcoming appointments.
  - A **Book a therapy** form on the agent page (`/agents/:id`): choose a therapy
    and a future date and time, and `POST` to `/agents/:id/appointments`.
    Therapies that treat one of the agent's open ailments are listed first, under
    "Recommended for you"; all other therapies follow under "Other therapies".
  - The agent page lists the agent's **upcoming appointments**, soonest first,
    each with a **Cancel** button that `POST`s to `/appointments/:id/cancel`.
  - A valid booking redirects back to the agent page with a confirmation
    ("Appointment booked. Your couch awaits."); an invalid one re-renders with `400`,
    an error tied to the failing field, and the submitted values kept.
- **Dashboard**
  - `GET /dashboard`: one page for staff and agents with
    - totals: agents, open ailments, upcoming appointments;
    - **open ailments** across all agents, most severe first, then newest, each
      linking to its agent;
    - **upcoming appointments** across all agents, soonest first, each showing
      the agent (linked), therapy and time.
- **Navigation:** the header links to Agents, Therapies and Dashboard, with
  `aria-current="page"` on the current section. The home page links to the dashboard.
- **Responsive design** and **brand colors** on every new page and form
  (see `specs/tech-stack.md`).

Out of scope (later):

- Visual polish and light/dark refinements (roadmap Phase 6).
- Creating, editing or deleting agents or therapies; resolving ailments from the UI.
- Rescheduling an appointment (cancel and book again instead).
- Therapist calendars, capacity or fixed time slots.
- Authentication or separate staff/agent views: one dashboard for everyone.
- Time zones: all times are clinic time (see Decisions).

## Data model

**Therapy** (`therapies` table)

| Field              | Type    | Notes                                    |
|--------------------|---------|------------------------------------------|
| `id`               | integer | primary key                              |
| `name`             | text    | required, e.g. "Context Window Detox"    |
| `description`      | text    | required                                 |
| `duration_minutes` | integer | required, greater than 0                 |

**Therapy treats** (`therapy_treats` table): one row per phrase.

| Field        | Type    | Notes                                  |
|--------------|---------|----------------------------------------|
| `therapy_id` | integer | foreign key to `therapies.id`          |
| `phrase`     | text    | lowercase, e.g. "context window"       |

In TypeScript, `Therapy` carries `treats: string[]`.

**Appointment** (`appointments` table)

| Field        | Type    | Notes                                                  |
|--------------|---------|--------------------------------------------------------|
| `id`         | integer | primary key                                            |
| `agent_id`   | integer | required, foreign key to `agents.id`                   |
| `therapy_id` | integer | required, foreign key to `therapies.id`                |
| `starts_at`  | text    | clinic time, `YYYY-MM-DDTHH:MM`                        |
| `status`     | text    | `scheduled` or `cancelled`; new bookings are `scheduled` |
| `booked_at`  | text    | ISO 8601 timestamp, set by the server                  |

## Decisions

- **Matching therapies to ailments:** a therapy treats an ailment when one of its
  `treats` phrases appears in the ailment's title, ignoring case. Seed phrases are
  chosen so every seeded ailment kind has at least one therapy.
- **Clinic time:** the booking form uses `<input type="datetime-local">`, whose
  value (`YYYY-MM-DDTHH:MM`) is stored as is and compared with the server's local
  clock. Times are shown as written, e.g. "Fri 4 Dec 2026, 14:30". No time zones.
- **Booking rules** (checked on the server): the therapy must exist; the time
  must be a valid `YYYY-MM-DDTHH:MM`, in the future, and no more than 365 days ahead;
  the agent may not already have a `scheduled` appointment at the same time.
- **Upcoming** means `status = 'scheduled'` and `starts_at` later than now.
  Cancelled and past appointments are not shown.
- **Cancel:** `POST /appointments/:id/cancel` sets the status to `cancelled` and
  responds `303` to the agent page. Unknown ids return `404`; cancelling an
  already-cancelled appointment is a harmless no-op.
- **Seed data:** therapies, their phrases and the sample appointments are seeded
  only when the `therapies` table is empty, separately from the agent seed, so a
  database created before the MVP also gets them. Seeded appointments are set 1–7
  days after seed time so the dashboard is never empty on a fresh demo.
- **Testable clock:** form parsing and "upcoming" queries take `now` as a
  parameter (default: the current time) so tests can fix it.
- **Code layout** follows Phase 2: types in `src/db/types.ts`, tables in
  `src/db/schema.ts`, seed rows in `src/db/seed.ts`, plain data-access functions in
  `src/db/` (pages never write SQL), form parsing in `src/appointmentForm.ts`,
  pages in `src/pages/` (`Therapies.tsx`, `Dashboard.tsx`), routes in `src/app.tsx`.
- **Form safety:** `hono/csrf` and the 16 KB `hono/body-limit` cover
  `/appointments/*` as well as `/agents/*`.
- **Accessibility:** same rules as Phase 2 (field errors with `aria-invalid` and
  `aria-describedby`, `Error:` page title, visible focus, 44px tap targets).
  Each Cancel button names its appointment for screen readers.

## Audience notes

A booth demo should go: Dashboard → an agent with an open ailment → report
"Asked to 'just make it pop' 40 times" → book the recommended therapy for
tomorrow → back to the Dashboard and see the new ailment and appointment there.
