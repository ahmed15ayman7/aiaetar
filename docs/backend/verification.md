# Public certificate verification (Verification feature)

Status: **done** in `backend/`. Covered by integration tests (9) and unit tests for name matching and IP masking, and run end to end on Postgres + Redis with real Chromium. The page itself (`/verify` on the public site) belongs to `web/` and is built on this API.

## How someone checks a certificate

| Method | Endpoint (`/api/v1/public/verify`) | What it needs |
|---|---|---|
| QR code / link | `GET /{code}` | the 10-character code printed in the QR |
| Without the QR | `POST /search` | `serial` **or** `idNumber` (+ optional `idType`: NationalId, Passport), always with `firstName` |
| Upload the PDF | `POST /pdf` (multipart `file`) | the file; matched by its SHA-256 and never stored |

How lookups are matched:

- **Typed codes:** upper or lower case and dashes are accepted. The letters Crockford Base32 leaves out are read as what people mean: O → 0, I/L → 1.
- **First name:** the name typed must match the holder's first name, in Arabic or English.
  - Hamza forms, ة/ه, ى/ي, diacritics and case are ignored.
  - A compound first name matches written either way ("عبد الله" or "عبدالله").
- **Wrong name:** a right serial with the wrong name looks exactly like an unknown serial from outside. The log records it as `NameMismatch`.
- **ID number:** returns the person's **currently valid** certificates only. The number never appears in the answer or the log.

## What the page gets, by status

| Status | Fields | Not included |
|---|---|---|
| `Valid` | name, title (program, or certificate type), serial, facility (contract cohorts), issue date, expiry, version, `pdfUrl`, `previewUrl`, `linkedInUrl`, `verifyUrl` | ID number, phone, photo |
| `Expired` | same as Valid, with the expiry date | LinkedIn |
| `Suspended` | name, title, serial, suspension date | reason, dates, preview, PDF |
| `Revoked` | name, title, serial, revocation date | the internal reason, issue date, preview, PDF |
| `OlderVersion` | (PDF upload of a version a correction replaced) name, title, serial, `verifyUrl` of the current version | files |
| `NotFound` | nothing | any hint of forgery or of why |

More details:

- **Language:** names and titles come in the request's language (`Accept-Language`), from the certificate's own snapshot.
- **Downloads:** `GET /{code}/pdf` (the signed PDF) and `GET /{code}/preview` (PNG) work for Valid and Expired only. Anything else gets `404 Verification.FileUnavailable`.
- **Preview:** the PNG is made by the PDF job together with the PDF, with a faint "نسخة عرض · PREVIEW" watermark so it can't pass for the signed document.
- **LinkedIn:** an "Add to profile" link, prefilled in English with the program, institute, month/year, serial and verify link.
- **Search engines:** every response carries `X-Robots-Tag: noindex, nofollow`.

## Protection

- **Rate limit:** every public endpoint runs under the `verify` rate limit (30 requests/minute per IP by default).
- **Human check:** after 5 failed checks (`NotFound`) from one IP within 10 minutes, the next check answers `428 Verification.ChallengeRequired`.
  - The page then shows Cloudflare Turnstile and sends its token in the `X-Turnstile-Token` header.
  - A bad token gets `400 Verification.ChallengeFailed`. A good one clears the count.
  - The check is off when `Verification:TurnstileSecretKey` is empty, as in development. **Set it in production.**
  - The failure counter is keyed by a hash of the IP, so the cache never holds the address.
- **Cache:** each certificate's public data is cached for 5 minutes (`Verification:CacheSeconds`), keyed by code.
  - Approval, correction, suspension, reinstatement, revocation and a finished PDF clear it at once, so a revocation shows on the next check.
  - "Expired" is worked out on every read, not cached.

## The verification log (CERT-F09)

Every check is a row in `VerificationAttempts`. It records:

- the method and the result;
- the certificate (when one matched);
- the serial or code typed (to spot guessing);
- the name mismatch flag;
- the IP with its host part zeroed (IPv4 /24, IPv6 /48);
- the user agent.

`Country` and `City` columns are ready for a local GeoLite2 lookup (verification reports, R2).

`GET /api/v1/verification/attempts?result=&certificateId=&from=&to=` (`quality.view`) returns the log newest first. It's held by the CEO, the head of education and the quality manager.

## "بلّغ المعهد" (report to the institute)

How a report flows:

1. **Submitted:** `POST /api/v1/public/verify/reports`, a multipart form with:
   - `name`, `email` and `note` (required);
   - `organization` and `triedValue` (optional);
   - an optional `file` (PDF or a photo, up to 10 MB), stored in the private `reports` bucket.
2. **Read:** staff with `quality.view` read reports with `GET /api/v1/verification/reports?status=New` and `/reports/{id}`. The attached file opens through `GET /files/{id}`, also `quality.view`.
3. **Closed:** `POST /reports/{id}/review` with an optional note. A second review is `409`.

## Configuration

| Setting | Default | |
|---|---|---|
| `Verification__TurnstileSecretKey` | empty (check off) | Cloudflare Turnstile secret; production should set it |
| `Verification__FailuresBeforeChallenge` | 5 | |
| `Verification__FailureWindowMinutes` | 10 | |
| `Verification__CacheSeconds` | 300 | 0 turns the cache off |
| `RateLimiting__VerifyPermitLimit` / `VerifyWindowSeconds` | 30 / 60 | |

## Migration `AddVerification`

The migration makes these changes:

- **New tables:** `VerificationAttempts` and `VerificationReports`.
- **Certificate versions:** a new `PreviewFileId` column.
- **No backfill:** PDFs already made are not re-rendered for a preview, because re-rendering would change their fingerprint and break checks of copies people already downloaded. Those versions simply have no preview (only development data has any).

## Development data

- **Checks:** 120 checks over the last two months across every result, plus:
  - a guessed code;
  - a real serial with the wrong first name;
  - an older version uploaded.
- **Reports:** one new, with an attached PDF; one reviewed, with a 2000-character note.

## Lost certificate ("بدل فاقد")

`POST /public/verify/lost-certificates` with `idNumber` (+ `idType`) always gives the same answer. If the number belongs to someone with an email and issued certificates, a 24-hour link to all their certificates goes to that email (at most one an hour). `GET /public/verify/holder/{token}` lists them. See `notifications.md`.

## Left for later

| What | Where it lands |
|---|---|
| The `/verify` page itself: server-rendered, mobile-first, Open Graph tags, status colour + word + icon, Turnstile widget | `web/` |
| An email to the CEO and quality manager for each new report (the scope only asks for it on their dashboard) | If the institute wants it: one more template |
| Country and city of each check (GeoLite2), and the verification report | Reports (R2) |
| Partner API (`GET /v1/certificates/{serial}` with a key per organization) | R3 |
| Load test of verification (200–500 users), with the login load test still open | Before release. NBomber is the tool the rules name, but recent versions need a paid license for business use: decide that first |
