# Facility portal

Status: **done** in `backend/` and `admin/`. Covered by `Integration/Controllers/PortalTests` and
`e2e/tests/admin/portal.spec.ts`.

A facility's own people sign in and follow their work with the institute: readiness, findings, badges, training,
payments, requests, the manual and its assistant.

## Where it lives

The portal is part of the admin app, under `/portal` (sign-in at `/portal/login`), so it shares the sign-in, the BFF,
the pickers and the deployment. A facility account opened anywhere else in the admin app is sent to `/portal`; staff
opened in the portal are sent back.

## Accounts

A facility account is a `User` with a `FacilityId` and a `FacilityRole`. It holds no staff permission, so every staff
endpoint answers 403. Facility, role and department are read from the database on each request: a stopped account is
out at once.

| Role | Opens |
|---|---|
| `GeneralManager` | everything, including payments and users |
| `QualityManager` | everything except payments and users |
| `DepartmentHead` | home, findings and training of their department, assistant, guides |
| `Employee` | assistant, guides, their own training |

Only the institute creates or changes a general manager (403 `FacilityAccounts.OwnerByInstitute`). The rest are added
by the general manager or by the institute. Everyone sets their own password from an invitation.

Each facility may belong to one `Holding`. The holding's own dashboard is not built.

## What goes back and forth

| The facility sends | The institute answers in |
|---|---|
| Evidence that a finding is closed | `/findings/{id}`: verify, or send back with a note |
| Evidence for a badge condition, inside the renewal window | `/badges/{id}`: accept that file |
| A transfer receipt for a training cohort | `/approvals?tab=pay`: confirm with 2FA, or refuse with a reason |
| A request (`REQ-YYYY-NNNN`) | `/facility-requests`: a state and a reply; `Done` needs a reply |

Each one raises an in-app notification for the staff who hold the matching permission. There is no online payment.

A contract cohort shows in the portal only when it carries a `FacilityId`, chosen when the cohort is opened or
later on `/facilities/cohorts`, the screen that links the cohorts recorded before the portal with a typed name only.
A cohort can move to another facility until the first one sends a receipt (409 `Cohorts.HasFacilityReceipt`); its
trainees' departments and the last rejection note are cleared when it moves.

## Endpoints

- `/api/v1/portal/...`: the portal itself. Every call is scoped to the caller's facility, never to an id they send.
- `/api/v1/facilities/{id}/accounts` and `/departments` (`facilities.manage`).
- `/api/v1/facility-requests` (`facilities.view` to read, `facilities.manage` to answer).
- `/api/v1/holdings` (`facilities.view` / `facilities.manage`).
- `PUT /api/v1/cohorts/{id}/facility` (`programs.manage`); `GET /api/v1/cohorts?linked=false`.
- `POST /api/v1/cohorts/{id}/contract-receipt/reject` (`payments.confirm`); `GET /api/v1/cohorts?receiptWaiting=true`.

## Development data

`facility-gm`, `facility-quality`, `facility-head`, `facility-employee`, `facility-invited`, `facility-stopped`,
`nile-gm` and `oasis-gm` (an empty portal), all `@dev.aiaetar.local` with the development password.

## Deploying

The migration `AddFacilityPortal` is applied by hand before the new code starts; see `migrations.md`.
