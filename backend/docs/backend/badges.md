# Badges register (R1b)

The qualification badge a facility may put on its wall, its website and its print. One badge per facility and
standard. Every badge carries eight conditions from the guide, and none of them is skipped: a badge that cannot
show its evidence for all eight is never submitted, let alone issued.

## What a badge is

| Field | Meaning |
| --- | --- |
| `type` | `Ims`, `Iso9001`, `Iso14001`, `Iso45001`, `Iso22000`, `QualificationCompleted` (codes `IMS`, `QMS`, `EMS`, `OHS`, `FSMS`, `QLF`) |
| `facilityId` | The holder. A retired facility cannot open a new badge. |
| `scope` / `scopeAr` | What the badge covers, in both languages. Printed on the badge and shown on the public page. |
| `number` | `BDG-{code}-{year}-{00001}`. Allocated once, at approval, and never changes, not even on renewal. |
| `verifyCode` | 10 characters from the QR alphabet, same rule as certificates. The QR points at `/verify/badge/{code}`. |
| `status` | `Draft`, `PendingApproval`, `Issued`, `Suspended`, `Withdrawn` |
| `currentVersion` | Starts at 1; every renewal adds one. The number and the QR stay. |
| `issuedAt` / `expiresAt` | Twelve months. A renewal starts where the current validity ends, so renewing early costs nothing. |
| `withdrawalRemovalDueAt` | Withdrawal plus fourteen days: the facility's window to take the badge down. |
| `removalConfirmedAt` | Set when the facility tells us the badge is down. |

## The eight conditions

From `docs/references/markdown/badges-policy-guide.md`, in guide order, held in `BadgeConditionCatalog` with the
English and Arabic wording:

1. The qualification programme for the field is completed under the AIAETAR methodology and recorded in the review
   and approval register.
2. The organisation's Integrated SOPs Manual is approved by its top management.
3. Field validation of the procedures and records for the field is completed (Appendix F of the manual).
4. Written approval for use is given by AIAETAR and by the General Manager of the organisation.
5. Only the badge for the field whose qualification is complete is used.
6. The scope is limited to the organisation named in the review and approval register and does not extend to other
   facilities or branches.
7. The official ISO logo and certification bodies' marks are never combined with these badges.
8. The sizes, colours and rules in the policy guide are followed.

Each condition needs its own uploaded evidence before the badge can be submitted. `POST /badges/{id}/conditions/{position}`
takes the stored file id; the file is uploaded first through `POST /badges/files`.

## Lifecycle

```
Draft ──submit (8/8 conditions)──► PendingApproval ──approve (2FA, not the preparer)──► Issued
  ▲                                                                            │        │
  └────────────── update / complete conditions (draft only) ────────────────────┘        │
                                                                                        ├─renew (2FA)──► Issued, version+1, +12 months
                                                                                        ├─suspend (2FA, reason)──► Suspended ─reinstate──► Issued
                                                                                        └─withdraw (2FA, reason)──► Withdrawn ─removal-confirmed──► Withdrawn
```

Rules the service enforces:

- Only a draft is editable, and only a draft takes conditions.
- Submission is refused while any of the eight lacks evidence; the message says how many are still missing.
- Approval needs the approver's second factor and a different person from the one who prepared the badge
  (`Badges.SelfApproval`), the same separation of duties as certificates.
- Renewal, suspension, reinstatement and withdrawal all need the second factor. The reason for a suspension or a
  withdrawal is internal: the public page never shows it.
- The number is allocated atomically through `BadgeSerialCounters` (`INSERT ... ON CONFLICT`), so two approvals at
  the same moment cannot take the same number.

## Public page

`GET /api/v1/public/badges/{code}`, anonymous, behind the same verify rate limit as the certificate page and
`noindex`. It returns the status in public words (`Valid`, `Suspended`, `Withdrawn`, `Expired`), the facility name,
the field, the scope, the number and the dates, plus the wording disclaimer. It never returns the conditions, the
evidence, any person, or the internal reason for a suspension or a withdrawal.

The wording rule from the guide holds everywhere a badge is described: never "ISO Certified", never a claim of
certification. `BadgeWording` holds the disclaimer and the list of forbidden phrases; the wording is checked by
`BadgeWordingTests`.

## Permissions

| Permission | Who has it | Second factor |
| --- | --- | --- |
| `badges.view` | CEO, Education Manager, Certificates Officer, Quality Manager | no |
| `badges.draft` | Certificates Officer | yes |
| `badges.approve` | CEO | yes |

Sensitive permission: `badges.approve`.

## API

| Method | Route | Permission |
| --- | --- | --- |
| GET | `/api/v1/badges` | `badges.view` |
| GET | `/api/v1/badges/{id}` | `badges.view` |
| POST | `/api/v1/badges` | `badges.draft` |
| PUT | `/api/v1/badges/{id}` | `badges.draft` |
| POST | `/api/v1/badges/{id}/conditions/{position}` | `badges.draft` |
| POST | `/api/v1/badges/files` | `badges.draft` |
| POST | `/api/v1/badges/{id}/submit` | `badges.draft` |
| POST | `/api/v1/badges/{id}/approve` | `badges.approve` |
| POST | `/api/v1/badges/{id}/renew` | `badges.approve` |
| POST | `/api/v1/badges/{id}/suspend` | `badges.approve` |
| POST | `/api/v1/badges/{id}/reinstate` | `badges.approve` |
| POST | `/api/v1/badges/{id}/withdraw` | `badges.approve` |
| POST | `/api/v1/badges/{id}/removal-confirmed` | `badges.approve` |
| GET | `/api/v1/public/badges/{code}` | anonymous |

## Migration

`AddBadges` creates `Badges`, `BadgeConditions` and `BadgeSerialCounters`, with a restrict-delete foreign key to
`Facilities` so an issued badge keeps its holder.

## Tests

`Aiaetar.WebAPI.Tests/Integration/Controllers/BadgeTests.cs` — eight tests covering the eight conditions on draft,
the submission gate with its missing count, the approval and its number, permission and second factor on approval,
renewal keeping number and QR, suspension hiding the badge from the public page until reinstatement, the fourteen-day
removal window, and the public page's wording and fields.

## Not in this slice

Badge PDF generation and printing (R2), and the facility-side self-service view of its own badges (R2).
