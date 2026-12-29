# Files and certificate PDFs (PDF + Files feature)

Status: **done** in `backend/`. The work is checked three ways:

- Covered by integration tests and two signature unit tests.
- Run end to end against Postgres and Redis with real Chromium, once with folder storage and once with S3 storage (a local S3 emulator).
- The signed PDF checked with `pdfsig`, and its QR decoded.

## Certificate PDFs

```text
approve ──▶ version.PdfStatus = Pending ──CertificatePdfJob (every 5 s)──▶ render (Chromium) ──▶ sign (PAdES) ──▶ store ──▶ Rendered
                                                         └── error ──▶ retried next cycle; after 5 attempts ──▶ Failed ──retry──▶ Pending
```

- **Approval never waits for the PDF.** Approving only marks the version `Pending`. A slow or broken renderer can't hold up or roll back an approval, and a restart picks up where it stopped. Bulk approval of 200 is rendered in batches of 10 without waiting between them.
- **More than one API instance is safe.** Each attempt is claimed with one atomic update (`PdfAttempts` from n to n+1 while still `Pending`), so two instances never render the same version.
- **Every approved version has its own PDF.** A correction (v2) gets a new PDF. The older version keeps its own, and both stay downloadable.
- **A preview image comes with it:** a PNG of the same page with a faint "نسخة عرض · PREVIEW" watermark, for the verification page (see `verification.md`).

### What is printed

The certificate is one A4 landscape page in the Design System's navy and gold. It shows:

- the institute's name and the seal;
- the template's title in both languages, and the template's own wording with `{prog}`, `{hours}`, `{from}`, `{to}` and its fields filled in;
- the holder's name in both languages;
- the serial, the issue date, the expiry date (if any) and the version number (from v2);
- the signature line;
- a QR code pointing to `{Urls:Site}/verify/{verifyCode}`;
- the scope's disclaimer: "مستند تأهيل / تدريب صادر عن AIAETAR وفق نطاقه المبيّن، ولا يُعد اعتمادًا حكوميًا أو شهادة مطابقة ISO…".

How it's built:

- **Fonts:** Cairo and Amiri (OFL), embedded in the assembly and inlined into the page. The server needs no fonts installed, and every PDF looks the same.
- **Seal:** `Aiaetar.Services/Assets/Images/seal.png`.
- **Signatory:** `Pdf:SignatoryTitle` and `Pdf:SignatoryName`.
- **Safety:** every value is HTML-escaped, and English values inside Arabic sentences are isolated (`<bdi>`) so the sentence keeps its direction.
- **No network:** Chromium blocks every request except `data:`, so a certificate can't load anything from the network.

### The signature

- **Format:** PAdES baseline B-B (`/SubFilter /ETSI.CAdES.detached`) with SHA-256 and the ESS signing-certificate-v2 attribute. It covers the whole file.
- **Verification:** checked with `pdfsig`, which reports "Signature is Valid". A unit test also checks that changing one byte breaks the signature.
- **How it's made:** PDFsharp 6.2.4 (MIT) prepares the signature field, then the service writes the CAdES signature itself with .NET's `SignedCms`.
  - PDFsharp 6.5 needs an AGPL or commercial license, so we stay on 6.2.4.
  - `System.Security.Cryptography.Pkcs` is pinned to 10.0.16, because older versions have known vulnerabilities.
- **Certificate:** `Signing:PfxBase64` and `Signing:PfxPassword`.
  - Development and tests make a temporary self-signed one.
  - Any other environment refuses to start without it.
  - Moving to a CA-issued certificate later only means changing that value. See `backend/README.md` to create one.
- **Fingerprint:** `PdfSha256` on the version is the SHA-256 of the stored signed file. Public verification can compare an uploaded PDF against it.

## Reports

The assessment report, the readiness measurement and the certificate batch minutes share one look, the institute's book
template: `ReportTemplate.Build` adds the cover, the header and footer of each page and the back cover around a report's
own body. `ReportLogos` supplies the facility's logo and its holding's; a report with no facility prints without them.

## File storage

| Bucket | What | Who can open it |
|---|---|---|
| `certificates` | signed PDFs, `{serial}/v{n}-{id}.pdf` | `certificates.view` |
| `documents` | supporting documents for corrections | `certificates.view` |
| `receipts` | InstaPay receipts | `payments.confirm` or `programs.manage` |
| `logos` | facilities' and holdings' logos, images only | `facilities.view` |

How storage works:

- **Where:**
  - `Storage:Provider=S3` is MinIO in production, or any S3-compatible service. Buckets are created on first use, named `{BucketPrefix}{bucket}`, and never given a public policy.
  - `FileSystem` is for development and tests.
- **File rows:** each file is a row in `Files` with its type, size, SHA-256 and original name.
- **Downloads:** files are only downloaded through the API, which checks the caller's permission for that bucket every time.

**Upload checks:**

- **Type:** JPEG, PNG or PDF, detected from the file's own bytes (an HTML page named `.png` is refused with `415 Files.TypeNotAllowed`).
- **Size:** receipts up to 5 MB, documents up to 10 MB (`413 Files.TooLarge`). The request itself is capped just above that, so an oversized body isn't read.
- **Empty files:** refused with `Files.Empty`.
- **Names:** the original name is kept for display only. Paths and control characters are stripped, and the storage key is generated.

## Receipts

- **Staff:** `POST /enrollments/{id}/receipt` is now a multipart form with `paymentRef`, `paidAmount` and an optional `file`. The file is optional because the receipt may have arrived on paper.
- **Trainee:** `POST /enrollments/{id}/receipt-link` makes a private link, valid for 14 days.
  - The link is `{Urls:Site}/receipt/{token}`, with a 32-byte random token. Only its SHA-256 is stored.
  - A new link cancels the previous one.
  - The public page reads `GET /public/receipts/{token}`, which shows the name, program, cohort, amount due and whether an upload is possible.
  - It sends `POST /public/receipts/{token}` with the same fields as the staff form, but the file is required.
- **Link rules:**
  - The link stops working once it expires or the payment is confirmed.
  - While a receipt waits for review, a second upload is refused. After a rejection, the same link works again.
  - Unknown, expired and already-paid links all answer the same `404 Enrollments.ReceiptLinkInvalid`.
  - The public endpoints are under the stricter `verify` rate limit.

## Corrections now need an uploaded document

CERT-F06's supporting document is now a file, uploaded in two steps:

1. Upload it with `POST /certificates/files` (multipart `file`). The response is the file's id.
2. Send `supportingDocumentFileId` with the correction. `supportingDocumentRef` stays as an optional reference, such as a memo number.

A missing id is `422`. An id that isn't an uploaded document (a receipt, say) is `400 Certificates.SupportingDocumentNotFound`.

## Endpoints (`/api/v1`)

| Method | Path | Permission | Notes |
|---|---|---|---|
| GET | `/certificates/{id}/pdf?version=` | `certificates.view` | the signed PDF, inline; `409 Certificates.PdfPending` / `PdfFailed` until ready |
| POST | `/certificates/{id}/pdf/retry?version=` | `certificates.approve` | only for a version whose PDF failed |
| POST | `/certificates/files` | `certificates.draft` | supporting document upload |
| GET | `/files/{id}` | by bucket (table above) | download |
| POST | `/enrollments/{id}/receipt` | `programs.manage` | multipart, file optional |
| POST | `/enrollments/{id}/receipt-link` | `programs.manage` | 14-day private link |
| GET, POST | `/public/receipts/{token}` | public (the token is the credential) | trainee's upload page |

The certificate version DTO now also carries `pdfStatus`, `pdfSha256`, `pdfRenderedAt` and `supportingDocumentFileId`. The enrollment DTO carries `receiptFileId` and `receiptLinkExpiresAt`.

## Migration `AddFilesAndPdf`

The migration makes these changes:

- **New table:** `Files`, with a unique (`Bucket`, `Key`) index and an index on `Sha256`.
- **Certificate versions:** new columns `PdfStatus`, `PdfAttempts`, `PdfError`, `PdfRenderedAt` and `SupportingDocumentFileId`, plus indexes on (`PdfStatus`, `DecidedAt`) and `PdfSha256`.
- **Enrollments:** new columns `ReceiptLinkTokenHash` (unique) and `ReceiptLinkExpiresAt`.
- **Backfill:** every version already approved or superseded is set to `Pending`, so the job makes their PDFs after deploy.

## Development data

- **Certificates:** every seeded approved version starts `Pending`, so the dev API renders all of them within seconds of starting.
- **Sample files:**
  - a PNG receipt and a PDF receipt (with an Arabic file name) on two receipts waiting for review;
  - the supporting document of the corrected certificate.

## Left for later

| What | Where it lands |
|---|---|
| The final certificate design, the real seal and Dr. Farhat's signature image | Waiting for the institute; only the HTML template and two assets change |
| The CA-issued signing certificate | Waiting for the institute; a configuration change |
| InstaPay number on the public receipt page | Waiting for the number; it goes in site settings |
| WhatsApp-ing the receipt link and the certificate (email is done: `notifications.md`) | R2 |
| Virus scanning of uploads | Before opening uploads beyond staff and receipt links, if the institute wants it; the type check already refuses anything but JPEG/PNG/PDF |
