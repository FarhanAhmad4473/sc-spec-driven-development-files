# MVP — Therapies, Appointments & Dashboard: Plan

Work through the task groups in order. Check off each task as it is done.

## 1. Therapies: types, schema and seed

- [x] 1.1 Add `Therapy` (with `treats: string[]`) to `src/db/types.ts`.
- [x] 1.2 Create the `therapies` and `therapy_treats` tables in `src/db/schema.ts`.
- [x] 1.3 Seed 5–6 playful therapies and their phrases, covering every seeded ailment kind.
- [x] 1.4 Add `listTherapies` (name order, with `treats`) and `getTherapy` to `src/db/`.
- [x] 1.5 Add `therapyTreats(therapy, ailment)`: true when a phrase appears in the title, ignoring case.

## 2. `/therapies` page

- [x] 2.1 Create `src/pages/Therapies.tsx`: each therapy's name, description,
      duration and the ailments it treats.
- [x] 2.2 Wire `GET /therapies` in `src/app.tsx`.
- [x] 2.3 Add **Therapies** to the header navigation.

## 3. Appointments: types, schema, seed and data access

- [x] 3.1 Add `Appointment`, `AppointmentStatus` and `NewAppointment` to `src/db/types.ts`.
- [x] 3.2 Create the `appointments` table with a `CHECK` on `status` and foreign keys.
- [x] 3.3 Seed 3–4 scheduled appointments 1–7 days after seed time.
- [x] 3.4 Add `listUpcomingAppointments(db, { agentId?, now? })` (soonest first,
      with therapy and agent names), `getAppointment`, `addAppointment` and `cancelAppointment`.

## 4. Booking and cancelling on the agent page

- [x] 4.1 Add `src/appointmentForm.ts`: parse `therapyId` and `startsAt`, applying
      the booking rules in `requirements.md`, with `now` as a parameter.
- [x] 4.2 Add an **Appointments** section to `AgentDetail.tsx`: upcoming
      appointments with a Cancel button each, and a **Book a therapy** form with
      the therapy `<select>` (Recommended / Other optgroups) and a `datetime-local` input.
- [x] 4.3 Wire `POST /agents/:id/appointments`: `303` to the agent page with a
      confirmation on success; `400` with a field error and kept values on failure;
      `404` for an unknown agent.
- [x] 4.4 Wire `POST /appointments/:id/cancel`: `303` to the agent page; `404` for an unknown id.
- [x] 4.5 Apply `csrf()` and the 16 KB body limit to `/appointments/*`.

## 5. Dashboard

- [x] 5.1 Add `listOpenAilments(db)` (severe → mild, then newest, with agent name) and a `countSummary(db, now)`.
- [x] 5.2 Create `src/pages/Dashboard.tsx`: totals, open ailments, upcoming appointments.
- [x] 5.3 Wire `GET /dashboard`; add **Dashboard** to the header and a link from the home page.

## 6. Responsive styles, tests and validation

- [x] 6.1 Style therapies, appointments, the booking form and the dashboard
      mobile first in `static/styles.css`, using the brand tokens.
- [x] 6.2 Add `tests/therapies.test.ts`, `tests/appointments.test.ts` and
      `tests/dashboard.test.ts` covering every check in `validation.md`.
- [x] 6.3 Run `npm run typecheck` and `npm test`; fix anything that fails.
- [x] 6.4 Screenshot `/therapies`, an agent page and `/dashboard` at `375px` and
      `1280px` in light and dark mode with headless Chrome.
- [x] 6.5 Mark Phases 3–5 complete in `specs/roadmap.md` and link this spec.

## 7. Found during implementation

- [x] 7.1 Seed therapies whenever the `therapies` table is empty, so a pre-MVP
      `data/agentclinic.db` gets them too (recorded in `requirements.md`).
- [x] 7.2 Give agent links on dashboard cards a `44px` tap target.
- [x] 7.3 Take 375px screenshots inside a 375px iframe: headless Chrome on macOS
      won't size its window below about 500px, so the plain screenshots were cropped, not true 375px.

## 8. Spec clarifications (after the MVP review)

- [x] 8.1 One clinic clock: show ailment dates in local time, like appointments;
      add a "Time" section to `specs/tech-stack.md`.
- [x] 8.2 Block bookings that overlap one of the agent's sessions (start + duration),
      not just the same start time.
- [x] 8.3 Count a session in progress as upcoming and mark it "In session".
- [x] 8.4 Match therapy phrases as whole words, in the title or description.
- [x] 8.5 Allow cancelling only before a session starts (`409` after); record that
      there is no authentication for booking or cancelling.
- [x] 8.6 Record the edge cases: 365 days ahead is allowed, therapies in name
      order, and the dashboard lists the next 10 appointments with a total.
- [x] 8.7 Record the seeding rule (done in 7.1).
- [x] 8.8 Write down how to take narrow-width screenshots in `specs/tech-stack.md`.
