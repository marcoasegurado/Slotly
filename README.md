# Slotly

Appointment booking for a single small business or organization. Customers choose a service, date and time; the server assigns an eligible staff member. Staff review and manage their own appointments, and Admin manages services, schedules, appointments and reporting.

**Live:** https://slotly.marcoeduardo-asegurado.workers.dev

## Stack

- React 18 + TypeScript + Vite
- Cloudflare Workers with Hono
- Cloudflare D1 (SQLite)

The Vite client is served as Workers static assets, `/api/*` and `/cancel/*` run through the Hono Worker, and D1 provides persistence.

## Features

- **Public booking:** service, date and time selection against live availability, with guest or signed-in customer checkout. Pending requests never block a slot; only confirmed appointments do.
- **Guest cancellation:** a private, single-use link that works only while the request is pending, served with strict no-referrer/no-store headers.
- **Customer account:** email/password sign-in, booking history, appointment detail and pending self-cancellation.
- **Staff workspace:** dashboard, assigned queue, approve/decline/cancel, rescheduling within their own schedule, and weekly hours plus time off with conflict blocking.
- **Admin workspace:** business-wide dashboard and queue, approve/decline/cancel, reschedule, reassignment to another staff member, and service management.
- **Transactional email:** three message types (`request_received`, `booking_confirmed`, `booking_update`) written to a D1 outbox and retried on a 15-minute schedule. Delivery is disabled until a verified sender is configured.
- **Security:** PBKDF2 password hashes in a Durable Object, hashed opaque session cookies, origin-based CSRF checks, server-side role/ownership authorization and per-IP rate limits.

## Getting started

Requires Node.js 22+ and npm. Local Wrangler commands need workerd, which supports macOS 13.5+, Linux and Windows; on older macOS use a supported machine or the remote D1 API.

```bash
npm ci
npm run db:migrate:local
npm run db:seed:local
```

Run the API Worker and the Vite client in separate terminals:

```bash
npm run dev:worker   # Hono API on http://127.0.0.1:8787
npm run dev          # Vite on http://localhost:5173, proxies /api
```

Local D1 state lives in `.wrangler/` and is ignored by Git.

### Demo accounts

These accounts exist in the local seed only; production accounts are provisioned separately.

| Role | Email | Password |
|---|---|---|
| Customer | `maria@example.com` | `slotly-demo` |
| Staff | `ana@slotly.studio` | `slotly-demo` |
| Staff | `ben@slotly.studio` | `slotly-demo` |
| Staff | `ciel@slotly.studio` | `slotly-demo` |
| Admin | `admin@slotly.studio` | `slotly-demo` |

## Configuration

`wrangler.toml` defines the Worker, static assets, D1 binding, Durable Object and the email retry schedule. Environment-specific values belong in `.dev.vars` locally or `wrangler secret put` at deployment; no secrets are committed.

| Variable | Purpose |
|---|---|
| `EMAIL_TRANSPORT` | `console`, `resend` or `none`. Production currently runs `none`. |
| `EMAIL_FROM` | Verified sender address for transactional email. |
| `EMAIL_REPLY_TO` | Optional reply-to address; defaults to the business email. |
| `RESEND_API_KEY` | Resend API key, stored as a secret only. |

Mutating API requests require an `Origin` header that matches the Worker origin. The Vite proxy preserves the browser origin, so client requests pass the same check.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` / `npm run dev:worker` | Vite client / Hono Worker |
| `npm run build` | Typecheck, then build the client to `dist/` |
| `npm run typecheck` / `npm test` | TypeScript check / Vitest suite |
| `npm run db:migrate:local` / `db:seed:local` | Apply migrations / seed local D1 |
| `npm run admin:reset` / `staff:create` / `services:create` | Provision production accounts and services |
| `npm run qa:ui:audit` / `qa:ui:flows` / `qa:ui:accounts` | Browser QA harness (see `docs/TESTING.md`) |

The account provisioning commands write generated credentials to a gitignored `.local-secrets/` directory instead of printing them.

## Project structure

```text
worker/        Hono app, routes, middleware, services, repositories and email
src/           React client: pages, components, styles and API clients
migrations/    Ordered D1 schema migrations
seed/          Local-only seed data
scripts/       Provisioning, password tooling and the UI QA harness
tests/         Worker, repository and client tests
docs/          API, database, testing, deployment and UI references
```

## Documentation

| Document | Contents |
|---|---|
| `AGENTS.md` | Product decisions, security rules and phase status |
| `docs/API.md` | Routes, request/response contracts and status codes |
| `docs/DATABASE.md` | Schema, indexes and booking concurrency |
| `docs/TESTING.md` | Test matrix and browser QA harness |
| `docs/DEPLOYMENT.md` | Deployment runbook and rollback |
| `docs/UI_DESIGN.md` | Design tokens, shells, states and responsive rules |

## Deployment

The app runs on the Cloudflare Workers Free plan with the `slotly` D1 database. The current version is `c33fa7de-0243-4136-935c-5ee014e614f5` (23 November 2026). No custom domain is configured and no billing is enabled.

Known limitations:

- Transactional email is disabled until a verified Resend domain and key exist.
- PBKDF2 runs at 100,000 iterations, the workerd ceiling, inside a Durable Object to stay within the Free plan's CPU budget.
- The admin reports summary/CSV screen, staff management and business settings screens are not built yet; the reports API is available.

Deployment steps and remote-change approval rules are in `docs/DEPLOYMENT.md`.
