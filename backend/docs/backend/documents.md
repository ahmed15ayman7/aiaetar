# The other documents (R1b)

A certificate and a badge are two kinds of document. This is the rest of the register: the documents the institute
issues that are neither. Every one of them carries a number, a QR that resolves to a public page, an approval with
the second factor, and the same states as a certificate (`Draft`, `PendingApproval`, `Issued`, `Withdrawn`).

## Kinds

| Kind | Code | Holder | Where it comes from |
| --- | --- | --- | --- |
| `ResultsTranscript` | `TRN` | Person | Generated: programme, modules and hours from the enrollment's programme, completion date from the enrollment. Refused until the enrollment is completed. |
| `ProfessionalAssessment` | `PAR` | Person | A form filled in inside the system: the summary is what the assessor writes. |
| `ReadinessAssessment` | `RAR` | Facility | Prepared outside, uploaded as a PDF. |
| `InternalAudit` | `IAR` | Facility | Prepared outside, uploaded as a PDF. |
| `ImplementationSupport` | `ISR` | Facility | Prepared outside, uploaded as a PDF. |
| `FollowUp` | `FIR` | Facility | Prepared outside, uploaded as a PDF. |
| `Manual` | `MAN` | Facility | An operating manual written for the facility, uploaded as a PDF once its QR is printed in it. |
| `InstitutionalManual` | `INS` | Facility | The facility's institutional manual, drafted and uploaded the same way. |
| `ExternalCertificate` | `EXT` | Facility | A certificate another body issued (ISO, say). The institute only registers it. |

The four uploaded reports cannot be drafted without their PDF: upload it through `POST /documents/files` first, then
send its file id as `sourceFileId` (English) or `sourceFileArId` (Arabic). A document may carry both; one is enough. Submission refuses a report whose PDF is missing.

A manual is the exception, because its QR sits inside the PDF: `POST /documents` with `kind: Manual` (or `InstitutionalManual`) and a
`facilityId` answers a draft that already carries `verifyCode` and `verifyUrl`. Place that QR in the book, upload the
finished PDF, and put its id on the draft with `PUT /documents/{id}` (`sourceFileId` and `sourceFileArId`, which work on any uploaded
kind's draft). When the book was printed first, send the
code in its QR as `verifyCode` on creation (409 `Documents.CodeTaken` if a document ever held it). Approval keeps the code. The book's own code (`AIAETAR-…`) belongs in the title, so a reader can compare
the page with the cover. This register does not feed the assistant: that is the PDF uploaded on the facility's page.

Another body's certificate (`ExternalCertificate`) follows the manual's path: the draft gives the QR, the issuer places it
on the certificate, and the finished PDF is uploaded before approval. It needs `externalIssuer`, `externalNumber`,
`externalIssuedOn` and `externalValidUntil` (stored as `expiresAt`, the end of that day in Cairo); `summary` is its scope.
`externalUrl` is optional, an https link on `iafcertsearch.org` only, and like everything else it can change only while
the document is a draft. The verify code is the issuer's own number (letters and digits only), so one code works here, at the issuer and on IAF;
a live record keeps its number (409 `Documents.ExternalNumberTaken`), and a deleted, withdrawn or expired one gives it to a renewal.
The public page names the issuer and says the institute did not issue it.

## The transcript

A results transcript is not typed in. `POST /documents` with `kind: ResultsTranscript` and an `enrollmentId` reads the
enrollment, its cohort, the programme and the programme's modules, and stores a snapshot:

- English: `Programme: {title} ({hours} hours). Cohort {code}. Completed {date}. Modules: 1. {title} ({h}h); ...`
- Arabic: the same with the programme's and modules' Arabic titles.

Hours come from the modules when the programme has any, otherwise from the programme's own hours. The holder name is
the person's name as it was at drafting, so a later rename never rewrites an issued transcript.

## Lifecycle

`Draft` → `submit` → `PendingApproval` → `approve` (second factor) → `Issued` → `withdraw`
(second factor, with a reason) → `Withdrawn`.

Whoever holds `documents.approve` may approve a document they prepared themselves, by the owner's decision; the audit log
keeps both names. Certificates and badges keep the two-person rule. The second factor is the authenticator code or a
passkey: `POST /auth/step-up/passkey` answers a single-use code that goes in `twoFactorCode`.

The number is `DOC-{code}-{year}-{00001}`, allocated atomically through `DocumentSerialCounters` at approval. The
verify code (allocated at approval too, except a manual's) is 10 characters from the QR alphabet, the same rule as certificates and badges, and resolves to
`/verify/document/{code}` on the public site (`web/src/app/(app)/verify/document/[code]`).

## Public page

`GET /api/v1/public/documents/{code}`, anonymous, behind the verify rate limit and `noindex`. It returns the status
in public words (`Valid`, `Withdrawn`, `Expired`), the kind name, the title, the holder, the number and the dates.
A draft or a document waiting for approval is not on the page at all: it answers 404.

`GET /api/v1/public/documents/{code}/file?lang=ar|en` answers the PDF of a kind that carries its QR (`Manual`, `InstitutionalManual`, `ExternalCertificate`) while it
is issued, so whoever has the code can read and download it; `hasFile` and `hasFileAr` say which languages exist. The
site shows it as a flipbook in the visitor's language. The four reports never open there: they are about the facility.

## Permissions

| Permission | Who has it | Second factor |
| --- | --- | --- |
| `documents.view` | CEO, Education Manager, Certificates Officer, Quality Manager | no |
| `documents.draft` | Certificates Officer | yes |
| `documents.approve` | CEO | yes |

## API

| Method | Route | Permission |
| --- | --- | --- |
| GET | `/api/v1/documents` | `documents.view` |
| GET | `/api/v1/documents/{id}` | `documents.view` |
| POST | `/api/v1/documents` | `documents.draft` |
| PUT | `/api/v1/documents/{id}` | `documents.draft` |
| POST | `/api/v1/documents/{id}/submit` | `documents.draft` |
| POST | `/api/v1/documents/files` | `documents.draft` |
| POST | `/api/v1/documents/{id}/approve` | `documents.approve` |
| POST | `/api/v1/documents/{id}/withdraw` | `documents.approve` |
| GET | `/api/v1/public/documents/{code}` | anonymous |
| GET | `/api/v1/public/documents/{code}/file` | anonymous |

## Migration

`AddDocuments` creates `Documents` and `DocumentSerialCounters`. No foreign key to people or facilities: the holder
is stored as a name snapshot plus an id, so a document keeps saying what it said when it was issued.

`AddExternalCertificate` adds the four nullable `External*` columns.

## Tests

`Aiaetar.WebAPI.Tests/Integration/Controllers/DocumentTests.cs` — the transcript generated from a completed
enrollment, refusal for an enrollment that has not completed and for an unknown one, the uploaded report's PDF
requirement and its facility requirement, the CEO approval and the public page, the approver's own document approved, withdrawal
visible on the page, a manual keeping its code from draft to public page, a printed manual bringing its own code, a file in each language, only a manual in force opening its file in public, another body's certificate from draft to public page, and a draft absent from the public page.

## Deviations and gaps

- **The cover page is not composed.** The scope says the four uploaded reports get a cover page with the number, the
  QR and the digital signature added by the system. This slice stores the PDF, the number and the QR and keeps them
  linked; composing a cover page onto an uploaded PDF needs the PDF pipeline (it belongs with the R2 document
  rendering work). Nothing here claims the cover page exists.
- **Certificates and badges are not rows in `Documents`.** The scope describes a Document as the common idea, with a
  certificate and a badge as two kinds of it. Rewriting certificates and badges onto one table would touch the whole
  certificate lifecycle and its tests for no behaviour the user can see, so the register is separate and shares the
  lifecycle, the number scheme, the QR rule and the public page shape instead. If a single register is wanted later,
  this is the point to fold them in.
