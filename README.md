# Slotly

Appointment booking for one small business. The React/Vite client is wired to the Hono API on Cloudflare Workers with D1 persistence: public business/services and availability, guest and customer booking plus cancellation, customer history, staff review/reschedule/availability, and admin appointment, service and dashboard screens. Phases 3–9 built the Worker, D1 schema, authentication and sessions, services and availability, guest/customer booking, staff/admin appointment management, transactional email and admin reporting; Phase 10 added the live client wiring, strict guest-cancellation-page headers, the browser QA harness and the deployment runbook. The client has since had design-only refinement passes — corrected contrast tokens, one shared workspace shell, a fixed mobile action bar for primary actions, and native `<dialog>` modals — and is live at `https://slotly.marcoeduardo-asegurado.workers.dev`.

## Run locally

Install dependencies and prepare the local D1 database:

```bash
npm ci
npm run db:migrate:local
npm run db:seed:local
```

Local Wrangler commands require workerd, which supports macOS 13.5+ only. On macOS 12.7 these commands fail; remote D1 operations and `wrangler deploy` still work through the API.

Run the API Worker and the Vite client in separate terminals:

```bash
npm run dev:worker   # Hono API on http://127.0.0.1:8787
npm run dev          # Vite on http://localhost:5173, proxies /api
```

Checks:

```bash
npm run typecheck
npm test
npm run build
```

With both dev servers running and local D1 seeded, the browser QA harness drives a real
Chromium-family browser through the client flows (see `docs/TESTING.md` §11):

```bash
npm run qa:ui:audit      # signed-out page audit at 390/768/1440
npm run qa:ui:flows      # booking, cancellation, customer, staff, admin, responsive
npm run qa:ui:fixture    # adds the forced-password QA account (local D1 only)
npm run qa:ui:accounts   # availability conflicts, password change, forced change
npm run qa:ui:cleanup    # removes QA accounts (local D1 only)
```

Local D1 state lives in `.wrangler/` and is ignored by Git. Browser QA runs create real
local bookings; reseed with `npm run db:seed:local` for a clean demo dataset.

Mutating API requests require an `Origin` header that exactly matches the Worker origin, for example:

```bash
curl -i -X POST http://127.0.0.1:8787/api/auth/login \
  -H "Origin: http://127.0.0.1:8787" \
  -H "Content-Type: application/json" \
  --data "{\"email\":\"maria@example.com\",\"password\":\"slotly-demo\"}"
```

The Vite proxy preserves the browser origin, so requests from `http://localhost:5173` pass the same check.

> **Password hashing:** PBKDF2-HMAC-SHA-256 runs at 100,000 iterations — the maximum workerd accepts — inside a `PasswordHasher` Durable Object, so it fits the Workers Free plan's 10 ms request CPU budget. Older hashes are upgraded on the next successful login.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Customer | `maria@example.com` | `slotly-demo` |
| Staff | `ana@slotly.studio` | `slotly-demo` |
| Staff | `ben@slotly.studio` | `slotly-demo` |
| Staff | `ciel@slotly.studio` | `slotly-demo` |
| Admin | `admin@slotly.studio` | `slotly-demo` |

These accounts exist in the local D1 seed with PBKDF2 hashes; the seed never contains plaintext passwords. The seed also gives Ana, Ben and Ciel demo weekly working hours so availability and schedule endpoints have realistic data. Guests can book without an account. A guest cancellation link is shown on the request-received page and emailed once transactional email is enabled.

The React client signs in against the Worker with an `HttpOnly` session cookie. `npm run qa:ui:audit|flows|accounts` exercises these accounts in a real browser against local D1, and `npm run qa:ui:cleanup` removes the QA-only accounts it creates.

## Deployment

The app is deployed on Cloudflare:

- React/Vite client served through Cloudflare Workers static assets.
- Hono API running on Cloudflare Workers.
- Cloudflare D1 for persistence.

Live at `https://slotly.marcoeduardo-asegurado.workers.dev` on the Workers Free plan. The current version is `c33fa7de-0243-4136-935c-5ee014e614f5` (commit `9ce1538`, 23 November 2026), serving `index-DxPOEeWH.js` / `index-Co_rXgR-.css`. No billing was enabled, no custom domain is configured, and email delivery is disabled until a verified Resend sender exists.

`docs/DEPLOYMENT.md` is the Phase 10 runbook: preflight checks, the PBKDF2/CPU decision, D1 migrations, business settings and first-Admin bootstrap, secrets, deploy, smoke tests, rollback and known limitations. Remote changes require approval for that exact step.

## Implemented flows

Backend foundation (Phase 3):

- Ordered D1 migration for users, staff profiles, services, working hours, time off, appointments, guest cancellation tokens, business settings, sessions, notification outbox and audit logs.
- Hono Worker with `GET /api/health`, `GET /api/public/business` and `GET /api/public/services`.
- Typed D1 repositories, a local-only seed and schema/API tests against `node:sqlite`.
- `GET /api/public/business` and `GET /api/public/services` are wired into the React client with runtime validation and a safe fallback to demo data when the Worker is unavailable.

Authentication and sessions (Phase 4, backend):

- PBKDF2-HMAC-SHA-256 password hashes in a versioned format (`pbkdf2-sha256$v1$<iterations>$<salt>$<hash>`), with an 8–128 character policy. 100,000 iterations is the workerd ceiling; hashing runs in a Durable Object so the Free plan's 10 ms request budget is not exceeded.
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` and `POST /api/auth/change-password`. Legacy hashes are rehashed on successful login.
- Opaque session tokens in an `HttpOnly`, `SameSite=Lax` cookie; D1 stores only the token's SHA-256 hash. Sessions expire after 7 days and are revoked on logout or password change.
- Origin-based CSRF protection for mutating requests, role and forced-password-change middleware, generic login failures and best-effort per-isolate login/registration rate limits.
- Local demo users with hashed passwords. Regenerate them with `npm run auth:hash:demo`; benchmark hashing with `npm run auth:bench`.
- The client signs in through these routes: session startup calls `GET /api/auth/me`, and sign-in, registration, logout and the forced/voluntary password change all call the Worker.

Services, schedules and availability (Phase 5, backend):

- `GET /api/public/availability` returns 15-minute Unix-second slots for an active service and business-local date. Only `confirmed` appointments block availability; `pending` requests do not. Public slots omit the assigned staff member.
- The availability engine fits the full service duration inside working hours, excludes time off and confirmed overlaps, ignores past starts and selects the least-loaded eligible staff member.
- `GET`/`PUT /api/staff/availability`, `POST /api/staff/time-off` and `DELETE /api/staff/time-off/:id` manage the signed-in staff member's schedule. A change that would invalidate a future `pending` or `confirmed` booking returns `409 SCHEDULE_CHANGE_CONFLICT` with safe affected booking references.
- `GET`/`POST /api/admin/services` and `PATCH /api/admin/services/:id` manage services. Deactivation returns `409 SERVICE_HAS_FUTURE_BOOKINGS` while future bookings remain.
- DST-safe business-timezone conversion, half-open overlap rules and the schedule-conflict rules are covered by unit, repository and API tests.

Guest and customer bookings (Phase 6, backend):

- `POST /api/public/bookings` creates a `pending` request after revalidating the exact start against the availability engine. The server calculates the end time from the service duration and assigns an eligible staff member; clients never choose staff.
- Guest bookings return a one-time cancellation token. D1 stores only its SHA-256 hash, and the token expires at the appointment start or after 72 hours, whichever comes first.
- `POST /api/public/guest-cancellation` cancels only the linked pending guest booking. Unknown, used, expired, confirmed, cancelled and other invalid links all return the same `404 CANCELLATION_LINK_UNAVAILABLE`.
- `GET /api/customer/bookings`, `GET /api/customer/bookings/:id` and `POST /api/customer/bookings/:id/cancel` require a customer session, use the public `SLO-...` reference and allow only pending self-cancellation.
- Booking creation and guest cancellation are rate limited per client IP. The client creates guest and signed-in bookings, reads customer history and cancels pending bookings through these routes.

Staff and admin appointment management (Phase 7, backend):

- `GET /api/staff/dashboard` returns the signed-in staff member's pending requests, today's pending/confirmed appointments and confirmed upcoming appointments with counts.
- `GET /api/staff/appointments` supports `status` and `scope` (`all`, `today`, `upcoming`) filters; `GET /api/staff/appointments/:id` exposes only appointments assigned to that staff member. Path values are the public `SLO-...` reference.
- Staff can approve a pending request, reject it, cancel a confirmed appointment, or reschedule within their own schedule. Approval rechecks the future start, working hours, time off and confirmed overlaps; a conflict never confirms silently.
- `PATCH /api/staff/appointments/:id` accepts only a new `startAt`. Staff cannot change the assigned staff member.
- Admin can list/filter every appointment, read any appointment, approve/reject/reschedule it, cancel pending or confirmed appointments, and reassign to another active staff member through `POST /api/admin/appointments/:id/reassign`.
- Reassignment validates the target staff member, working hours, time off, booking window and confirmed overlaps, and is audited. `GET /api/admin/staff` returns the read-only active-staff list used by the reassignment control.
- Approval/rejection/cancellation invalidates any guest cancellation token for that appointment. Audit rows are written for approve, reject, cancel, reschedule and reassign.
- The schedule, time-off and confirmed-overlap predicates are repeated inside the conditional `UPDATE`; the preflight checks provide clear errors, while the SQL remains the concurrency backstop.

Transactional email (Phase 8, backend):

- Exactly three customer-facing emails: `request_received`, `booking_confirmed` and `booking_update`. Rejection, staff/admin cancellation, staff/admin reschedule and admin reassignment all send `booking_update`; customer/guest self-cancellation sends nothing.
- Each email intent is written to `notification_outbox` in the same D1 batch as the booking insert or transition audit row, so the message and the database change cannot diverge.
- After the commit the Worker attempts delivery immediately. A provider failure is recorded on the row and never rolls back the booking or appointment change; the scheduled handler retries `pending`/`failed` rows every 15 minutes, up to 5 attempts, and reclaims `sending` rows abandoned for 15 minutes.
- The guest `request_received` email carries the private `/cancel/:token` link. Once sent, the stored payload drops the cancellation URL so the raw token is not kept at rest; the outbox never stores the token hash or other secrets.
- Transport selection: `EMAIL_TRANSPORT` (`console`, `resend`, `none`), otherwise Resend when `RESEND_API_KEY` is set, otherwise the console transport, with a silent no-op in tests. `EMAIL_FROM` defaults to a safe placeholder, and replies fall back to the business email.
- Resend is the production provider. Put `RESEND_API_KEY` in `.dev.vars` locally or set it with `wrangler secret put` at deployment; the key and any real sender domain are not committed. The `*/15` cron trigger in `wrangler.toml` is active on the deployed Worker, but every send is a no-op while `EMAIL_TRANSPORT=none`.

Admin dashboard and reports (Phase 9, backend):

- `GET /api/admin/dashboard` returns business-wide status totals, today's totals in the business timezone, pending/confirmed upcoming counts and the pending plus confirmed-upcoming workload for each active staff member.
- `GET /api/admin/reports/summary` accepts inclusive `from`/`to` business-local date keys plus `serviceId`, `staffId` and `status` filters. It returns totals and per-service/per-staff status breakdowns from grouped SQL aggregates rather than loading every appointment.
- `GET /api/admin/reports/export.csv` applies exactly the same filters and returns `text/csv` with an attachment filename, `X-Report-Rows` and `X-Report-Truncated`.
- CSV cells are RFC 4180 quoted and formula-like values are prefixed with an apostrophe. A single export is capped at 5000 rows and flags truncation; summary counts still cover every matching appointment.
- All three routes are admin-only. Invalid dates, reversed ranges, unknown statuses or malformed IDs return `422 VALIDATION_ERROR`. No new tables or indexes were required.

Quality and deployment preparation (Phase 10, deployed to workers.dev):

- `/cancel/*` is Worker-first so the guest cancellation page is served with `Referrer-Policy: no-referrer`, `Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow` and `X-Content-Type-Options: nosniff`. Guest tokens are redacted from error-log paths.
- `public/_headers` adds conservative baseline headers (`X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) to static pages.
- Password hashing runs in the `PasswordHasher` Durable Object at the runtime's 100,000-iteration ceiling. This keeps 210k-scale hashing off the request Worker's 10 ms Free-plan CPU budget; legacy weak hashes are rehashed on successful login.
- `npm run admin:reset` writes a one-time Admin password-reset SQL file and a generated password to a gitignored `.local-secrets/` directory; neither is printed to stdout.
- `npm run staff:create` creates the production Staff accounts with temporary passwords (`must_change_password`, 72-hour expiry), `staff_profiles` rows and weekly working hours; plaintext credentials go only to `.local-secrets/`.
- `npm run services:create` creates or updates the initial services idempotently.
- The Worker is deployed at `https://slotly.marcoeduardo-asegurado.workers.dev` against the `slotly` D1 database. Production has business settings, one Admin account, three Staff accounts and four services.
- Email is disabled (`EMAIL_TRANSPORT=none`) until a verified Resend domain and `RESEND_API_KEY` exist; no outbox rows are delivered yet.
- Client integration is complete for every implemented endpoint, and the signed-out audit plus the guest/customer/staff/admin browser flows pass at 390/768/1440 through `npm run qa:ui:audit|flows|accounts`. An automated contrast/axe pass is still missing.

Design refinement (client only, no API or permission change):

- Pass 1 corrected the token board: 3:1 non-text control borders and placeholder text, a fluid page title, 44px controls, unitless line heights and larger calendar cells. `tests/client/design-tokens.test.ts` computes WCAG contrast from the real token values.
- Pass 2 rebuilt the chrome: `WorkspaceLayout` serves both staff and admin from one nav config, the site header uses a monogram plus a native `popover` menu below 960px, both shells start with a skip link, `PageHeader` owns the page title, and the booking stepper is an ordered list.
- Pass 3 and the 23 November audit fixes replaced the hand-built overlay with a native `<dialog>` opened by `showModal()` — the browser now provides the top layer, inert page, focus containment, `Esc`/back-gesture dismissal and focus return — and added a fixed bottom `ActionBar` below 900px for the booking `Continue to details` and the staff/admin approve/decline/cancel decisions. The inline copies are hidden at that width, so no control is duplicated. The reschedule Date/Start time pair now shrinks instead of overflowing its sidebar card. `tests/client/ui-contract.test.ts` guards the dialog, scroll-containment, single-action and field-grid contracts.
- `docs/UI_DESIGN.md` documents the shell, dialog and narrow-screen action-bar contracts; `AGENTS.md` records the remaining passes (customer pages, workspace pages, dialogs/motion, accessibility review).

Client flows (all Worker-backed):

- Public service/date/time selection, guest booking and signed-in customer booking.
- Guest cancellation with a private token that works only while the request is pending; read-only GET page, explicit POST cancellation.
- Customer sign-in, registration and appointment history/detail/cancel.
- Staff workspace:
  - dashboard, assigned queue and filters;
  - appointment review, approve, decline and cancel;
  - reschedule within the signed-in staff member's own schedule;
  - weekly working hours and time off, blocked when a change would invalidate a future booking.
- Admin workspace: dashboard, business-wide queue and detail, reschedule, reassignment to another active staff member, cancel, and service create/edit/deactivate.
- Below 900px, the primary booking and review actions stay in a fixed bottom action bar, and confirmations use native modal dialogs.
- Pending requests never block customer availability; approval rechecks hours, time off and confirmed overlaps.
- Staff cannot reassign appointments or view another staff member's assignments.
- Forced first-login staff password change and voluntary password change.

Deferred: admin staff management (create staff, reissue a temporary password, deactivate), the business settings screen, the reports summary/CSV screen, and an automated contrast/axe pass.

## Source layout

- `AGENTS.md` — short source of truth for agent behavior, product decisions, security rules and phase status.
- `docs/` — on-demand references: `API.md` (routes and contracts), `DATABASE.md` (schema and concurrency), `TESTING.md` (test matrix), `DEPLOYMENT.md` (Phase 10 runbook) and `UI_DESIGN.md` (Figma direction, tokens, states).
- `worker/` — Hono app, auth/public/staff/admin routes, middleware, error envelope, availability engine and typed D1 repositories.
- `worker/email/` — email event contract, HTML/text templates and the console/Resend/no-op transports.
- `worker/auth/` — password hashing and the Durable Object-backed hashing service, session cookies, role middleware and rate limiting.
- `worker/durable-objects/` — `PasswordHasher`, which runs PBKDF2 outside the request Worker's CPU budget.
- `worker/repositories/` — typed D1 access for users, sessions, services, schedules, business settings, bookings, managed appointments, notification outbox, audit logs and report aggregates.
- `worker/services/` — availability calculation, schedule validation, availability-context loading, booking/token lifecycle, staff/admin appointment management, email dispatch/retry and dashboard/report generation.
- `worker/lib/` — timezone/date helpers, reference and token encoding, password hashing, log-path redaction and RFC 4180 CSV escaping.
- `public/` — static files copied into the Vite build, including `_headers` response rules.
- `migrations/` — ordered D1 schema migrations; never edit an applied migration.
- `seed/local.sql` — local-only sample business settings, services, hashed demo accounts and demo working hours.
- `scripts/` — local password-hash generation (demo and Admin bootstrap), PBKDF2 benchmark, and the `ui-qa/` Chrome DevTools Protocol browser harness.
- `tests/` — schema, repository, auth, Worker API and report tests using an in-memory D1 adapter, plus `tests/client/` guards for the design tokens and the modal/responsive UI contracts.
- `src/lib/` — API clients, session state, time/availability helpers and React hooks.
- `src/components/` — shared UI and layout components, including `ActionBar` (narrow-screen actions), `Dialog` (native modal), `PageHeader` and both shells.
- `src/pages/` — customer routes plus `pages/staff/`, `pages/admin/` and `pages/manage/` (shared staff/admin appointment screens) workspace routes.
- `src/styles/tokens.css` and `src/styles/base.css` — design tokens and component styles.

See `AGENTS.md` for product rules and the phase status, plus `docs/API.md`, `docs/DATABASE.md`, `docs/TESTING.md`, `docs/DEPLOYMENT.md` and `docs/UI_DESIGN.md` for detailed references.
