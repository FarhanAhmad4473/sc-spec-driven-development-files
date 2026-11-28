# MVP — Therapies, Appointments & Dashboard: Validation

The MVP branch can be merged when all of the following pass. This is the same
bar as Phase 2.

## 1. Type check

- `npm run typecheck` exits with no errors.

## 2. Automated tests

`npm test` passes, each test starting from a fresh in-memory seeded database and
a fixed clock, calling `app.request()` directly. All Phase 1 and 2 tests still pass.

**Therapies**

- `GET /therapies` returns `200` and `text/html` and lists every seeded therapy
  with its name, description, duration and treated ailments.
- Every seeded ailment title is treated by at least one seeded therapy.
- `therapyTreats` matches whole-word phrases in the title or description, ignoring
  case, and does not match unrelated titles or partial words ("Namespaces").

**Booking**

- The agent page has a form posting to `/agents/:id/appointments` with
  `therapyId` and `startsAt` fields; therapies treating the agent's open ailments
  appear under "Recommended for you".
- A valid `POST` returns `303` to the agent page; the appointment then appears
  under upcoming appointments with a confirmation message, and on `/dashboard`.
- A `POST` with a missing or unknown therapy, a missing or malformed time, a time
  in the past or the current minute, a time more than 365 days ahead, or a session
  that overlaps one of the agent's scheduled sessions returns `400`, shows an error,
  marks the failing field `aria-invalid`, keeps the submitted values, and saves nothing.
- Exactly 365 days ahead is accepted; sessions that only touch are accepted;
  cancelled appointments don't block a booking.
- A `POST` to an unknown agent returns `404`.

**Cancelling**

- `POST /appointments/:id/cancel` returns `303` to the agent page, and the
  appointment no longer appears as upcoming there or on the dashboard.
- Cancelling a session that has started returns `409` and changes nothing.
- Cancelling an unknown id returns `404`; cancelling twice is harmless.

**Upcoming appointments**

- Only `scheduled` appointments that have not ended are shown, soonest first.
- A session in progress is shown as "In session", with no Cancel button.
- A session that has ended is not shown.

**Dashboard**

- `GET /dashboard` returns `200` and shows the agent, open-ailment and
  upcoming-appointment totals, matching the database.
- Open ailments are listed most severe first, each linking to its agent;
  resolved ailments are not shown.
- Upcoming appointments show the agent (linked), therapy and time; at most 10 are
  listed, with "Showing the next 10 of N" when there are more.
- Reporting an ailment or booking an appointment changes the dashboard totals by one.

**Safety**

- Form posts to `/agents/*` and `/appointments/*` with another site's `Origin`
  return `403`; bodies over 16 KB return `413`.
- Submitted text is shown escaped, not run as HTML.

**Navigation and responsive**

- The header links to `/agents`, `/therapies` and `/dashboard`, with
  `aria-current="page"` on the current section; the home page links to `/dashboard`.
- The new pages render inside `Layout` (viewport meta tag and stylesheet).
- New inputs, selects and buttons are at least `44px` high.

## Definition of done

- Every task in `plan.md` is checked off.
- Both checks above pass on a clean `npm install`.
- `npm run dev` on a fresh `data/agentclinic.db` shows seeded therapies and
  upcoming appointments.
- The booth demo in `requirements.md` works in a browser end to end.
- At `375px` and `1280px` wide (headless Chrome screenshots in light and dark
  mode, taken as described under "Responsive design" in `specs/tech-stack.md`), `/therapies`, an agent page and `/dashboard` have no horizontal
  scrolling, forms are easy to use, and text is readable.
- No out-of-scope work (Phase 6 polish, editing, rescheduling, auth) has been added.
