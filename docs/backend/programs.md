# Programs, cohorts, registration and payments (Programs feature)

Status: **done** in `backend/`. Covered by integration tests, and run end to end against Postgres + Redis.

## The model

- **Program:**
  - Code (`PRG-DIP-001`) and title in both languages, plus a description.
  - Category: Diploma, Course, Online or Workshop.
  - Status: Draft, Published or Archived.
  - Hours, price in EGP, and certificate validity in months (empty = never expires).
  - Ordered modules (the future LMS link point).
- **Cohort:**
  - A numbered run of a program: `PRG-DIP-001-2026-02`, the next number for that program and year.
  - Type **Open** (individual registration and payment) or **Contract** (booked by a facility, which pays once).
  - Dates, location in both languages, capacity, an optional price override, and trainers (people with the Trainer role).
- **Enrollment:** a person in a cohort, holding:
  - the price at registration, so a later price change doesn't touch what they owe;
  - the discount with its reason;
  - the amount actually transferred, the InstaPay reference, and who confirmed or rejected and when.

  Registering someone gives them the Trainee role if they didn't have it.

## The payment flow (open cohorts)

```text
Unpaid ──receipt (staff, or the trainee's private link)──▶ ReceiptSubmitted ──confirm (2FA code)──▶ Confirmed
                                                               │
                                                               └──reject (reason)──▶ Rejected ──new receipt──▶ ReceiptSubmitted
```

- **Who decides:** confirming and rejecting need `payments.confirm` (the CEO). Confirming also requires a multi-factor session **and a fresh 2FA code** (step-up).
- **"مستني اعتمادك":**
  - `GET /enrollments?paymentStatus=ReceiptSubmitted` lists the receipts waiting for a decision, oldest first.
  - Each row has `amountDiffers` when the transfer doesn't match the amount due.
- **Bulk confirmation (up to 200):**
  - First `…/bulk-confirm/preview`, which returns the count, the total, how many amounts differ, and what will be skipped and why.
  - Then `…/bulk-confirm`, with one 2FA code for the whole batch.
  - Only submitted receipts are confirmed; everything else is reported as skipped with a reason code.
  - The batch commits as a whole: one `SaveChanges`.
- **Concurrency:** a confirmation and a rejection racing on the same enrollment can't both win. The second one gets `409 Common.ChangedConcurrently`, because of a `RowVersion` concurrency token.
- **Certificate eligibility:** `eligibleForCertificate` = payment confirmed and the registration not withdrawn. This is the rule the Certificates feature will check.

## Facility (contract) cohorts

- **No individual payments:** trainees in these cohorts don't pay individually, and recording a receipt for one is refused with `Enrollments.PaidByFacility`.
- **One confirmation:** `POST /cohorts/{id}/contract-payment/confirm` takes a reference and a 2FA code. In one transaction, it marks the cohort paid and every enrollment in it confirmed.
- **Later joiners:** anyone who joins a cohort that is already paid starts out confirmed.
- **The facility itself:** for now it is the cohort's facility name in both languages. It becomes its own record with the Facilities and Contracts modules (R2).

## Endpoints (`/api/v1`)

| Method | Path | Permission | Purpose |
|---|---|---|---|
| GET | `/programs` | `people.view` | search (code and both titles), `category`, `status` |
| GET | `/programs/{id}` | `people.view` | details with modules |
| POST, PUT | `/programs`, `/programs/{id}` | `programs.manage` | the code is fixed once the program has cohorts |
| PUT | `/programs/{id}/modules` | `programs.manage` | replace the ordered module list |
| GET | `/cohorts` | `people.view` | `programId`, `type`, `status`, `trainerId`, `from`/`to`; soonest start first, with registration counts |
| GET | `/cohorts/{id}` | `people.view` | details with trainers |
| POST, PUT | `/cohorts`, `/cohorts/{id}` | `programs.manage` | the type is fixed once people are registered; capacity can't drop below the number registered |
| POST | `/cohorts/{id}/enrollments` | `programs.manage` | register a person (an optional discount needs a reason) |
| POST | `/cohorts/{id}/contract-payment/confirm` | `payments.confirm` + 2FA code | facility payment |
| GET | `/enrollments` | `people.view` | `cohortId`, `personId`, `paymentStatus`, `cohortType`, `status`, `hasDiscountOnly` |
| GET | `/enrollments/{id}` | `people.view` | details |
| PUT | `/enrollments/{id}/discount` | `programs.manage` | only before a receipt is in |
| POST | `/enrollments/{id}/receipt` | `programs.manage` | staff record a transfer: multipart reference + amount + optional file |
| POST | `/enrollments/{id}/receipt-link` | `programs.manage` | the trainee's 14-day private upload link (see `files-and-pdf.md`) |
| POST | `/enrollments/{id}/payment/confirm`, `…/reject` | `payments.confirm` | confirm needs a 2FA code; reject needs a reason |
| POST | `/enrollments/payments/bulk-confirm/preview`, `…/bulk-confirm` | `payments.confirm` | up to 200 |
| POST | `/enrollments/{id}/complete`, `…/withdraw` | `programs.manage` | |
| GET | `/public/programs`, `/public/programs/{code}` | public | published programs, modules, open cohorts with seats left |

The public catalog is cached in Redis per language for 15 minutes. Every change that affects it clears the cache: a program or cohort edit, a registration, or a withdrawal. It's built in 3 queries whatever the catalog's size.

## Step-up (reusable)

`IStepUpService.VerifyAsync(userId, code)` checks a fresh authenticator code before a sensitive action. Wrong codes count toward the same 15-minute lockout as wrong passwords. Confirming payments uses it now; approving and revoking certificates, and exporting, will use it too.

A passkey can stand in for typing the code: `POST /auth/step-up/passkey` answers a passkey on the caller's own account with a single-use code (two minutes) that goes in the same `twoFactorCode` field.

## Development data

- **Programs:** the 8 programs from the prototype, plus a draft and an archived one.
- **Cohorts:** one each of completed, in progress, open (two, one with a price override and a capacity of 3), facility (unpaid) and cancelled.
- **Registrations:** 24, covering every payment state:
  - 4 receipts waiting;
  - one transfer below the amount due;
  - one 50% grant with its reason;
  - one rejected.

## Left for later

| What | Where it lands |
|---|---|
| Sending the receipt link by WhatsApp (email is done: `notifications.md`) | R2 |
| Registration requests from the public site's form, reviewed in the inbox | Public site / Inbox feature |
| Program cover image (`CoverFileId`; storage exists, the upload endpoint doesn't) | R2 program content |
| Facilities and contracts as their own records | R2 (Facilities, Contracts) |
| Revenue report (paid vs list price, discounts and their reasons) | Reporting (Excel in R1) |

## Registration pages

Any program can have a public registration page at `aiaetar.com/register/{slug}`, with its own questions and its own list of requests. A request is a lead: nobody is registered in a cohort until staff do it.

| Method | Path | Permission | Notes |
|---|---|---|---|
| GET | `/registration-pages` | `programs.manage` | every page with its counts per status |
| GET, PUT | `/registration-pages/{programId}` | `programs.manage` | the settings; a program without a page answers defaults with `exists: false`, and the first PUT creates it |
| GET | `/registration-pages/{programId}/registrations` | `programs.manage` | `status`, `search`, paging |
| POST | `/registration-pages/{programId}/registrations/export` | `programs.manage` + `reports.export` | needs a 2FA code or passkey, recorded in the audit log |
| GET | `/registrations/{id}` | `programs.manage` | |
| PUT | `/registrations/{id}/status` | `programs.manage` | `New`, `Contacted`, `Accepted`, `Declined` |
| GET, POST | `/public/registration/{slug}` | public | the page, and the form (rate limited like the contact form) |

- **Texts:** title, description, hours and modules come from the program, whatever its status; a Draft program can take registrations. The page adds the fee wording, what the trainee receives, and the questions.
- **Questions:** up to 20, of type `Text`, `LongText`, `Choice`, `Number` or `Date`. Name, email and phone are always asked. An answer keeps the question's wording from the day it was given, and a reworded question keeps its id, so the export stays one column; a removed question keeps its column while it has answers.
- **Errors:** a refused answer comes back as `answers.{questionId}`. A closed page answers `409 RegistrationPages.Closed`.
- **IMS:** `ImsRegistrationSeeder` runs on every start of the live database. It creates the IMS diploma (Draft) with its page at `ims` once, and moves IMS requests that arrived as contact messages into it.
