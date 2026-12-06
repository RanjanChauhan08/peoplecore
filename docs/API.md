# PeopleCore API Reference

Base URL: `{API_BASE_URL}/api/v1` (e.g. `https://peoplecore-backend-production.up.railway.app/api/v1`)

All authenticated endpoints require `Authorization: Bearer <accessToken>`.
Errors are returned as `{ "error": { "code", "message", "requestId" } }`.

## Auth
| Method | Path | Description |
|---|---|---|
| POST | `/auth/login` | Email + password → access & refresh tokens |
| POST | `/auth/refresh` | Rotate a refresh token for a new access token |
| POST | `/auth/logout` | Revoke a refresh token |

## Employees & Departments
| Method | Path | Roles | Description |
|---|---|---|---|
| GET | `/employees` | any | List employees (paginated, filter by `department_id`, `status`) |
| GET | `/employees/:id` | any | Get one employee |
| POST | `/employees` | hr_officer, administrator | Create employee |
| PATCH | `/employees/:id/offboard` | hr_officer, administrator | Mark employee offboarding |
| GET | `/departments` | any | List departments |
| POST | `/departments` | hr_officer, administrator | Create department |

## Attendance
| Method | Path | Description |
|---|---|---|
| POST | `/attendance/events` | Record check-in/check-out (idempotent via `idempotencyKey`) |
| GET | `/attendance/employees/:employeeId` | List events for an employee |

## Leave
| Method | Path | Roles | Description |
|---|---|---|---|
| POST | `/leave/requests` | any | Submit a leave request |
| GET | `/leave/requests` | any | List requests (filter by `employee_id`, `status`) |
| PATCH | `/leave/requests/:id/decision` | manager, hr_officer, administrator | Approve/reject (transactional balance debit) |
| GET | `/leave/balances/:employeeId` | any | Get leave balances |

## Payroll
| Method | Path | Roles | Description |
|---|---|---|---|
| POST | `/payroll/periods` | payroll_specialist, administrator | Create a payroll period |
| GET | `/payroll/periods` | any | List payroll periods |
| POST | `/payroll/periods/:id/run` | payroll_specialist, administrator | Enqueue a payroll run (async, idempotent job) |
| GET | `/payroll/payslips/:employeeId` | any | List payslips for an employee |

## Performance / Documents / Audit
| Method | Path | Roles | Description |
|---|---|---|---|
| POST | `/performance` | manager, hr_officer, administrator | Create a review |
| GET | `/performance/employees/:employeeId` | any | List reviews |
| POST | `/documents` | any | Register a document |
| GET | `/documents/employees/:employeeId` | any | List documents |
| GET | `/audit-logs` | hr_officer, administrator | List audit log entries |

## Payroll & Analytics service (FastAPI, internal)
| Method | Path | Description |
|---|---|---|
| POST | `/calculate` | Compute gross/net pay from salary components |
| POST | `/analytics/workforce-summary` | Attendance-rate / leave-day summary across employees |
| GET | `/healthz` | Health check |
