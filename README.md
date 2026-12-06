# PeopleCore — HRMS Platform

Employee lifecycle, attendance, leave, and payroll platform (Project 07: Advanced/Very Difficult).

## Architecture

Service-oriented, matching the required stack:

| Service | Tech | Owns |
|---|---|---|
| `frontend` | Next.js (App Router) + TypeScript | UI only — no authoritative data |
| `backend` | Node.js + Express | Employees, departments, attendance, leave, payroll periods/payslips, performance, documents, audit logs (system of record via Postgres) |
| `payroll-service` | Python 3 + FastAPI + Pydantic | Pure payroll calculation + workforce analytics (stateless, bounded responsibility) |
| `automation-worker` | Node.js + BullMQ | Async, retry-safe payroll-run jobs (calls `payroll-service`, writes payslips idempotently) |
| Postgres | — | System of record |
| Redis | — | Job queue broker for the automation worker |

Request flow: browser → `frontend` → `backend` (JWT-authenticated REST) → Postgres. Payroll runs are
enqueued by `backend` onto Redis, processed asynchronously by `automation-worker`, which delegates the
actual calculation to `payroll-service` and writes results back as idempotent payslip upserts.

## Local development

```bash
cp .env.example .env
docker compose up --build
cd backend && npm install && npm run migrate && npm run seed
```

Frontend: http://localhost:3000 · Backend: http://localhost:4000 · Payroll service: http://localhost:8000

## Demo accounts (after seeding)

| Email | Password | Role |
|---|---|---|
| admin@peoplecoredemo.test | Passw0rd! | hr_officer |
| manager@peoplecoredemo.test | Passw0rd! | manager |
| employee@peoplecoredemo.test | Passw0rd! | employee |
| payroll@peoplecoredemo.test | Passw0rd! | payroll_specialist |

## Tests

```bash
cd backend && npm test            # Jest + Supertest: auth, RBAC, validation, happy/failure paths
cd payroll-service && pytest -q   # payroll calculation + workforce analytics
```

CI (`.github/workflows/ci.yml`) runs both suites plus a frontend production build on every push/PR.

## Design decisions & trade-offs

- **Service boundaries**: `backend` is the only service with direct Postgres write access to
  business data; `payroll-service` is stateless/pure (no DB credentials) so it can be scaled,
  tested, and reasoned about independently — it only computes, never persists.
- **Idempotency**: attendance events use a client-supplied `idempotencyKey` (unique per employee);
  payroll runs use a BullMQ `jobId` keyed to the payroll period, and payslips are upserted on
  `(payroll_period_id, employee_id)` — re-running a failed payroll job is always safe.
  Database writes that must be atomic (leave approval + balance debit) run inside a single
  transaction with row locks (`FOR UPDATE`) to prevent double-approval races.
- **Auth**: short-lived (15 min) JWT access tokens + rotating, hashed refresh tokens (7 days),
  matching the pattern used for ClientSphere. Role-based authorization is enforced per-route on
  the backend — the frontend never gates business rules on its own.
- **Validation**: all request bodies are validated server-side with Zod (Node) / Pydantic (Python)
  before touching business logic; the frontend's own form constraints are a UX convenience only.
- **Observability**: `/healthz` and `/readyz` on the backend, a Docker `HEALTHCHECK` reading the
  platform-injected `$PORT` (not a hardcoded port) on every containerized service, structured
  console logs, and graceful `SIGTERM`/`SIGINT` shutdown.

## API documentation

See `docs/API.md` for the full endpoint reference and `docs/postman_collection.json` for a ready-to-import
Postman collection. An OpenAPI/Swagger spec can be generated from the same route definitions on request.

## Deployment

Deployed the same way as ClientSphere: `db`, `redis`, `backend`, `automation-worker`, and
`payroll-service` as five Railway services (free-tier 5-service cap), `frontend` on Vercel with
`NEXT_PUBLIC_API_BASE_URL` pointed at the live backend.
