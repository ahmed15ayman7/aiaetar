# Certificates (Certificates feature, lifecycle)

Status: **done** in `backend/`, including the signed PDF ([`files-and-pdf.md`](files-and-pdf.md)) and public verification ([`verification.md`](verification.md)). Covered by integration tests, and run end to end against Postgres + Redis.

## The holder

A certificate's holder is a person **or** a facility (`holderType` in the details response, with `personId` or
`facilityId` set, never both). A facility certificate has no enrollment and no program; the template's own fields carry
its content. See [`facilities.md`](facilities.md).

## The lifecycle

```text
Draft ──submit──▶ PendingApproval ──approve (someone else + 2FA code)──▶ Issued ──suspend──▶ Suspended ──reinstate──▶ Issued
   ▲                   │                                                   │  │
   └──edit── Returned ◀┘ return (reason)                                   │  └──revoke (final)──▶ Revoked
                                                                           └──correction (reason + document) ─▶ v2 PendingApproval ─approve─▶ v2 Issued, v1 Superseded
```

"Expired" isn't stored: it is an issued certificate whose `ExpiresAt` has passed.

| Rule (scope) | How it works |
|---|---|
| Separation of duties | The approver can never be the one who prepared that version. Enforced by the server even for someone holding both permissions or a delegation. |
| Approval security | `certificates.approve`, a 2FA session, and a fresh 2FA code (step-up). |
| Numbering | `{type}-{template}-{year}-{5 digits}`, e.g. `TRN-001-2026-00045`. Reserved at the first approval from a counter per template per year: one atomic upsert, verified with 50 concurrent calls on Postgres giving 1–50 with no duplicates. The counter and the certificate commit together, so a failed approval doesn't burn a number. |
| Verification code | 10 random Crockford Base32 characters (no I, L, O or U), about 50 bits. Unique. It comes with the draft, or is typed in when a QR is already printed (`verifyCode`), and answers in public only after approval. The QR on the PDF points to `/verify/{code}`; the details response carries that full link as `verifyUrl` (`{Urls:Site}/verify/{code}`), so the admin shows the same QR. |
| Ready-designed certificate | Optional: PDFs made outside the system, Arabic and/or English (`sourceFileArId`, `sourceFileId`; `PUT /{id}/files` on a draft). The template is then not printed: the job signs the uploaded files, `/pdf` is the Arabic (or the only) one and `/pdf?lang=en` the English beside it. Both hashes answer "verify by file". The public page shows no preview picture for them. A file that cannot be signed (password, damaged, already signed) is refused at upload, and a correction needs the new file in every language the certificate has. Email and the facility portal carry the main file. Activating a test certificate in live gives it a new code and leaves its files behind, because they carry the test QR. |
| Snapshot | A draft freezes the name in both languages, program title, hours and cohort dates. Editing a draft takes a fresh snapshot; an approved version never changes. |
| Payment before a draft | Program-based templates (TRN, ATT, DIP, TOT) need the trainee's registration, and its payment must be confirmed: `409 Certificates.PaymentNotConfirmed`. |
| Eligibility (CERT-F02) | The preparer ticks "attendance and assessment confirmed" before submitting; the system doesn't compute them. |
| One per registration | A second live certificate of the same template for the same registration returns 409 with the existing one. |
| Warnings | E.g. no Arabic name, or the registration isn't marked completed. Shown to the approver, and a certificate with warnings is **left out of bulk approval**. |
| Bulk approval | Up to 200, one 2FA code, a preview first, all or nothing. Each item reports Approved or Skipped with a reason. |
| Correction (CERT-F06) | Needs a reason **and** an uploaded supporting document (`supportingDocumentFileId`, see `files-and-pdf.md`); a memo reference is optional. Same serial, same verification code, new version through approval; the older version becomes Superseded. One correction waits at a time; a returned one is reworked in place. |
| Suspension (CERT-F08) | Reasons from the manual: material change without reassessment, serious nonconformity, standard revised, misuse. Needs a note and a 2FA code. Reinstating needs a documented note. |
| Revocation | Final. Reasons from the manual: forgery, material error, not eligible, administrative decision. Note + 2FA code. A correction still waiting is closed with it. |
| History | Every step is an event (who, when, version, reason, note): the "السجل" tab. |
| Validity | The program's validity when there is one, else the template's (12 months for the ISO templates), counted from the first issue. A correction doesn't move it. |

## Templates

All 20 from the 2026 catalogue are seeded in every environment from `TemplateCatalog`, including their Arabic wording and placeholders.

- **Individual templates (R1a):** TRN, ATT, DIP, QLF, TOT, AUD, CMP, SPL, APP.
- **Organisation templates (R1b, active since the facilities registry landed):** ORG, EXC, QSE, PAR, QSA are facility
  only; IMS, QMS, EMS, OHS, FSMS, HACCP take a person or a facility.
- **Facility qualification (added 2026-12-30):** FQA-022 prints in Arabic only and FQE-023 in English only, on their own page (`FacilityQualificationHtmlBuilder`). They are two templates, so the two copies are two certificates with their own serial and QR. Fields: `company` (printed large, with the facility under it as its project), `field`, `standard`, `scope`, `reviewer`, `reviewerTitle`, `reviewerLicense`, typed in the template's language. The building photo ships with the code for Residences Heliopolis only, matched by the facility's name in either language; other facilities get a plain panel. When `standard` names 50001 the ISO 50001 badge prints beside the QR and the page takes its golds; each badge and its colours are one `Look` in that builder.
- **Template fields:** each template declares its own fields (`field`, `scope`, `level`, `reason`, `sites`, `from`). A draft must fill every one, and unknown keys are rejected.

## Delegation

- **Granting:** `POST /certificates/delegations` (`certificates.delegate`, the CEO) lends approval to an active user with 2FA on, for up to 30 days.
- **How the permission works:** it appears in the delegate's permission set while the delegation is live. Its cache entry ends at the next start or end of a delegation, so it turns on and off on time. Ending it early takes effect on the next request.
- **The record:** approvals made under a delegation record `onBehalfOfId` = the CEO. The printed signature stays the CEO's.

## Endpoints (`/api/v1/certificates`)

| Method | Path | Permission |
|---|---|---|
| GET | `/templates` | `certificates.view` |
| GET | `/` (`status`: Draft, PendingApproval, Returned, Issued, Suspended, Revoked, Expired; `templateCode`, `programId`, `cohortId`, `personId`, `issuedFrom`/`issuedTo`, `expiringWithinDays`, `correctedOnly`, `search` = serial prefix or holder name) | `certificates.view` |
| GET | `/{id}` (with versions and history) | `certificates.view` |
| GET | `/approvals` (oldest submission first) | `certificates.approve` |
| POST, PUT | `/`, `/{id}`; POST `/{id}/submit` | `certificates.draft` |
| POST | `/{id}/approve` (2FA code), `/{id}/return` (reason) | `certificates.approve` |
| POST | `/bulk-approve/preview`, `/bulk-approve` | `certificates.approve` |
| PUT | `/{id}/files` | `certificates.draft` |
| POST | `/{id}/corrections` | `certificates.draft` |
| POST | `/{id}/suspend`, `/{id}/reinstate`, `/{id}/revoke` (2FA code each) | `certificates.revoke` |
| GET, POST, DELETE | `/delegations` | `certificates.delegate` |

## Bulk issue from Excel

Under `/api/v1/certificates/bulk-issues`, all with `certificates.draft` (so 2FA):

| Method | Path | Purpose |
|---|---|---|
| GET | `/template` | the .xlsx template: 7 text columns with headers in both languages |
| POST | `/` | multipart: `cohortId`, `templateCode`, `Fields[key]=value` and `file` (.xlsx, up to 2 MB and 500 rows). Nothing is issued: the answer is the row-by-row preview. |
| GET | `/`, `/{id}` | the uploads, newest first; one upload with progress and every row's outcome |
| POST | `/{id}/confirm` | `{ eligibilityConfirmed: true }` (CERT-F02 for the whole upload). Queues it. |
| GET | `/{id}/errors` | the rows that weren't issued, with why, as .xlsx |

**Preview rules:**

- Each row is checked with the same rules as registering a person by hand. A duplicate ID inside the file is refused.
- An ID already in the registry links to that person. When the name in the file differs, the row becomes a **Warning**: the certificate uses the registered name and carries `Certificates.Warning.NameDiffersFromFile`, which keeps it out of bulk approval.
- **Payment:**
  - A trainee already in the cohort needs a confirmed payment.
  - A new trainee can only join a contract cohort whose payment is confirmed.
  - A closed or full cohort refuses new trainees.
- A row whose certificate of this template already exists is refused.

**Running:** `BulkIssueProcessingJob` claims a confirmed upload atomically and goes row by row. Each row is one transaction: register the person (or reuse them), register them in the cohort (or reuse that), draft, submit. A failed row is rolled back and recorded; the rest carry on. The audit trail shows the person who confirmed, with operation id `bulk-issue:{id}`.

- **Resumable:** a row's outcome commits with its certificate. A run that stops (a restart) is claimed again once no row has finished for 10 minutes, and carries on from the first unfinished row.
- **Both languages:** row messages are stored in English and Arabic and read in the reader's language.
- **Live progress:** SignalR hub at `/api/v1/certificates/bulk-issues/hub` (`certificates.draft`). Call `Watch(jobId)`; `progress` arrives after every row with the upload's counters. It sits under `/api/v1` so the admin reaches it through its BFF (Server-Sent Events or long polling; WebSockets don't pass the BFF).

## Development data

- **14 certificates:**
  - 5 issued TRN;
  - 3 waiting for approval (one with a warning);
  - one returned and one plain draft;
  - one suspended, one revoked, one expired;
  - one corrected (v1 superseded, v2 approved).
- **Counters:** the serial counters are seeded past the sample serials.
- **2 bulk-issue uploads:** one completed (issued, failed and invalid rows), and one in Arabic waiting for confirmation (a ready row and a warning).

## Left for later

| What | Where it lands |
|---|---|
| Redis backplane for the bulk-issue hub | More than one API instance (scope: R2) |
| Badges registry | R1b |
