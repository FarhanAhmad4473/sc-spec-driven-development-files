# MVP — Therapies, Appointments & Dashboard: Plan

Work through the task groups in order. Check off each task as it is done.

## 1. Therapies: types, schema and seed

- [ ] 1.1 Add `Therapy` (with `treats: string[]`) to `src/db/types.ts`.
- [ ] 1.2 Create the `therapies` and `therapy_treats` tables in `src/db/schema.ts`.
- [ ] 1.3 Seed 5–6 playful therapies and their phrases, covering every seeded ailment kind.
- [ ] 1.4 Add `listTherapies` (name order, with `treats`) and `getTherapy` to `src/db/`.
- [ ] 1.5 Add `therapyTreats(therapy, ailment)`: true when a phrase appears in the title, ignoring case.

## 2. `/therapies` page

- [ ] 2.1 Create `src/pages/Therapies.tsx`: each therapy's name, description,
      duration and the ailments it treats.
- [ ] 2.2 Wire `GET /therapies` in `src/app.tsx`.
- [ ] 2.3 Add **Therapies** to the header navigation.

## 3. Appointments: types, schema, seed and data access

- [ ] 3.1 Add `Appointment`, `AppointmentStatus` and `NewAppointment` to `src/db/types.ts`.
- [ ] 3.2 Create the `appointments` table with a `CHECK` on `status` and foreign keys.
- [ ] 3.3 Seed 3–4 scheduled appointments 1–7 days after seed time.
- [ ] 3.4 Add `listUpcomingAppointments(db, { agentId?, now? })` (soonest first,
      with therapy and agent names), `getAppointment`, `addAppointment` and `cancelAppointment`.

## 4. Booking and cancelling on the agent page

- [ ] 4.1 Add `src/appointmentForm.ts`: parse `therapyId` and `startsAt`, applying
      the booking rules in `requirements.md`, with `now` as a parameter.
- [ ] 4.2 Add an **Appointments** section to `AgentDetail.tsx`: upcoming
      appointments with a Cancel button each, and a **Book a therapy** form with
      the therapy `<select>` (Recommended / Other optgroups) and a `datetime-local` input.
- [ ] 4.3 Wire `POST /agents/:id/appointments`: `303` to the agent page with a
      confirmation on success; `400` with a field error and kept values on failure;
      `404` for an unknown agent.
- [ ] 4.4 Wire `POST /appointments/:id/cancel`: `303` to the agent page; `404` for an unknown id.
- [ ] 4.5 Apply `csrf()` and the 16 KB body limit to `/appointments/*`.

## 5. Dashboard

- [ ] 5.1 Add `listOpenAilments(db)` (severe → mild, then newest, with agent name) and a `countSummary(db, now)`.
- [ ] 5.2 Create `src/pages/Dashboard.tsx`: totals, open ailments, upcoming appointments.
- [ ] 5.3 Wire `GET /dashboard`; add **Dashboard** to the header and a link from the home page.

## 6. Responsive styles, tests and validation

- [ ] 6.1 Style therapies, appointments, the booking form and the dashboard
      mobile first in `static/styles.css`, using the brand tokens.
- [ ] 6.2 Add `tests/therapies.test.ts`, `tests/appointments.test.ts` and
      `tests/dashboard.test.ts` covering every check in `validation.md`.
- [ ] 6.3 Run `npm run typecheck` and `npm test`; fix anything that fails.
- [ ] 6.4 Screenshot `/therapies`, an agent page and `/dashboard` at `375px` and
      `1280px` in light and dark mode with headless Chrome.
- [ ] 6.5 Mark Phases 3–5 complete in `specs/roadmap.md` and link this spec.
