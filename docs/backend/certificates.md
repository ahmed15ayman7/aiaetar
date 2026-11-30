# Certificates (Certificates feature, lifecycle)

Status: **lifecycle done** in `backend/`. Covered by integration tests, and run end to end against Postgres + Redis. The signed PDF is the next feature (see "Left for later").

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
| Verification code | 10 random Crockford Base32 characters (no I, L, O or U), about 50 bits. Unique. The QR will point to `/verify/{code}`. |
| Snapshot | A draft freezes the name in both languages, program title, hours and cohort dates. Editing a draft takes a fresh snapshot; an approved version never changes. |
| Payment before a draft | Program-based templates (TRN, ATT, DIP, TOT) need the trainee's registration, and its payment must be confirmed: `409 Certificates.PaymentNotConfirmed`. |
| Eligibility (CERT-F02) | The preparer ticks "attendance and assessment confirmed" before submitting; the system doesn't compute them. |
| One per registration | A second live certificate of the same template for the same registration returns 409 with the existing one. |
| Warnings | E.g. no Arabic name, or the registration isn't marked completed. Shown to the approver, and a certificate with warnings is **left out of bulk approval**. |
| Bulk approval | Up to 200, one 2FA code, a preview first, all or nothing. Each item reports Approved or Skipped with a reason. |
| Correction (CERT-F06) | Needs a reason **and** a supporting-document reference. Same serial, same verification code, new version through approval; the older version becomes Superseded. One correction waits at a time; a returned one is reworked in place. |
| Suspension (CERT-F08) | Reasons from the manual: material change without reassessment, serious nonconformity, standard revised, misuse. Needs a note and a 2FA code. Reinstating needs a documented note. |
| Revocation | Final. Reasons from the manual: forgery, material error, not eligible, administrative decision. Note + 2FA code. A correction still waiting is closed with it. |
| History | Every step is an event (who, when, version, reason, note): the "السجل" tab. |
| Validity | The program's validity when there is one, else the template's (12 months for the ISO templates), counted from the first issue. A correction doesn't move it. |

## Templates

All 20 from the 2026 catalogue are seeded in every environment from `TemplateCatalog`, including their Arabic wording and placeholders.

- **Active now (R1a, the individual ones):** TRN, ATT, DIP, QLF, TOT, AUD, CMP, SPL, APP.
- **Waiting for the Facilities module (R1b):** the facility and "both" templates.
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
| POST | `/{id}/corrections` | `certificates.draft` |
| POST | `/{id}/suspend`, `/{id}/reinstate`, `/{id}/revoke` (2FA code each) | `certificates.revoke` |
| GET, POST, DELETE | `/delegations` | `certificates.delegate` |

## Development data

- **14 certificates:**
  - 5 issued TRN;
  - 3 waiting for approval (one with a warning);
  - one returned and one plain draft;
  - one suspended, one revoked, one expired;
  - one corrected (v1 superseded, v2 approved).
- **Counters:** the serial counters are seeded past the sample serials.

## Left for later

| What | Where it lands |
|---|---|
| The certificate PDF (HTML template with embedded fonts, QR), PAdES signature, SHA-256 fingerprint, storage in MinIO | **Next feature: PDF + Files.** The version already has `PdfFileId` and `PdfSha256`. |
| Public verification (QR, serial + name, PDF upload) with a short cache cleared on suspend and revoke | Verification feature |
| Emails: certificate ready (with PDF), and a revocation notice to the CEO | Notifications feature |
| Supporting document as an uploaded file instead of a reference | Files feature |
| Bulk issue from Excel | After Files |
| Facility holders and the R1b templates | Facilities module (R1b) |
| Badges registry | R1b |
