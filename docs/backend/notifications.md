# Notifications and email (Notifications feature, R1: email)

Status: **done** in `backend/`. Covered by integration tests (14) and unit tests for the renderer, the catalogue and signed links. Run end to end through a real SMTP server (a local one), with the message checked for structure and looked at rendered. In-app notifications (the bell and SignalR) are built on `feat/realtime` - see `realtime-notifications.md`. WhatsApp is R2.

## How it works

```text
a change (registration, approval, payment, ...)                    EmailDispatchJob (every 10 s)
  └─ NotificationService writes an EmailMessage ──same SaveChanges──▶ outbox ──▶ SMTP ──▶ Sent
                                                                       │ error: retry after 1 min, 5 min, 30 min, 2 h, 6 h
                                                                       └ 5th failure: Failed (retry from the log)
NotificationSchedulerJob (every 5 min): cohort reminders, expiry reminders, 8 AM digest ──▶ outbox
```

- **The outbox:** a message is written in the same save as the change that caused it, so it exists only if the change was saved. Requests never wait for the mail server.
  - A mail server that's down never fails or rolls back a certificate, a payment or a registration (scope).
  - **Atomic claim:** each send claims its message atomically, so more than one API instance never sends the same message twice.
- **Daily limit:** the outbox never sends more than `Email:DailyLimit` in any 24 hours. When the limit is near, sign-in and security mail goes first, then normal messages, then reminders.
- **Privacy:**
  - The address and bodies are stored encrypted, because bodies carry private links.
  - Bodies are erased once sent, and the send log never shows them.
- **Unsubscribe:** trainees who unsubscribe get no reminders or payment emails. Their certificate email still goes out (scope), and so does anything they ask for themselves. The log records those messages as `Skipped`.

## The messages (scope catalogue)

| Template | To | When | Notes |
|---|---|---|---|
| `RegistrationConfirmation` | trainee | registered in an open cohort | program, dates, place, amount, InstaPay number and name, **"upload the receipt" button** (the private 14-day link, created with the registration) |
| `RegistrationConfirmationContract` | trainee | registered in a facility cohort | no payment part |
| `PaymentConfirmed` | trainee | payment confirmed (single or bulk) | amount, reference, date |
| `PaymentRejected` | trainee | receipt rejected | the reason and a **new** upload link (the old one stops working) |
| `CohortReminder` | trainee | the day before the cohort starts (Cairo time) | once per registration |
| `CertificateReady` / `CertificateCorrected` | holder | when the **signed PDF** is ready (not at approval) | PDF attached; v2 says it replaces the earlier copy; once per version, so a retried render doesn't email again |
| `ExpiryReminder` | holder | 30 days before expiry | once per certificate |
| `LostCertificates` | holder | asked on the verification page | 24-hour link to all their certificates; at most one an hour |
| `DailyDigest` | CEO and any delegate active now | 8 AM Cairo, only if something waits | counts and the oldest date; once a day |
| `SecurityAlert` | the account itself | sign-in from a new device; a sensitive change made from their own account | **"This wasn't me"** ends every session and voids pending reset links (signed link, 7 days) |
| `SecurityNotice` | CEO, and the affected account | permissions or role changed, certificate revoked, delegation created | says who did it; no "not me" button, since the recipient didn't do it |
| `UserInvitation` | new staff | account created without a password | one-hour, single-use link to choose a password |
| `PasswordReset` | staff | "forgot password" | one-hour, single-use link |

Each email is laid out like this:

- **Languages:** Arabic, then English below it, in one email. Staff who prefer English get English first.
- **Branding:** the institute's identity (the seal travels inside the message, navy and gold), one button, and a plain-text copy.
- **Sender:** from "AIAETAR" `no-reply@`. Replies go to the contact address.
- **Unsubscribe:** trainee emails other than the certificate carry an unsubscribe link and the `List-Unsubscribe` / one-click headers that Gmail and Outlook use.
- **Mixed text:** a Latin value inside Arabic text (a cohort code, a reference) is isolated, so it keeps its own order.

## Editing the wording (settings)

`settings.manage` (the CEO, IT):

| Method | Path | |
|---|---|---|
| GET | `/notifications/templates` | the list, and which ones were edited |
| GET | `/notifications/templates/{key}` | wording in both languages, and its variables with labels |
| PUT | `/notifications/templates/{key}` | save; **an unknown `{variable}` is refused** (422 naming it) |
| POST | `/notifications/templates/{key}/preview` | the saved wording, or an unsaved draft in the body, rendered with sample values |
| POST | `/notifications/templates/{key}/reset` | back to the original wording |

How the templates behave:

- **Button links:** a button's link is fixed by the system and isn't editable.
- **Seeding:** `EmailTemplateSeeder` adds templates in every environment. It keeps untouched templates up to date with the catalogue (`EmailTemplateCatalog`) and never overwrites an edited one.

## The send log

- **Reading it:** `GET /notifications/emails?status=&templateKey=&personId=&userId=&from=&to=` (`audit.view`). It shows recipient, subject, status, attempts, the next try and the last error.
- **Retrying a failed message:** `POST /notifications/emails/{id}/retry` (`settings.manage`).

## Public endpoints

| Method | Path | |
|---|---|---|
| GET / POST | `/public/email/unsubscribe/{token}` | GET shows a masked address and the state (mail scanners follow links); POST unsubscribes, and is the one-click target |
| POST | `/auth/forgot-password` | always the same answer; auth rate limit |
| POST | `/auth/reset-password` | `userId`, `token`, `newPassword`: sets the password from an invitation or reset link, unlocks, ends every session |
| POST | `/auth/not-me` | the "this wasn't me" token |
| POST | `/public/verify/lost-certificates` | `idNumber` (+ `idType`); always the same answer |
| GET | `/public/verify/holder/{token}` | the page that link opens |

Signed links (unsubscribe, "not me", lost certificates) need no table. Each is purpose, id and expiry, signed with the HMAC key that already protects ID-number search:

- they survive restarts;
- a link for one purpose is useless for another;
- editing one breaks its signature.

Invitation and reset links are Identity's own tokens (one hour), which stop working once used.

## Changes to existing behaviour

- **Users:** `POST /users` no longer needs a password. Without one, the person gets an invitation email. `POST /users/{id}/invitation` sends it again (`409 Users.AlreadyActivated` once they chose a password). A password can still be given for someone who can't receive email yet.
- **Registration:** registering in an open cohort now creates the trainee's receipt link and emails it.
- **Rejection:** rejecting a receipt now replaces the receipt link.

## Configuration

| Setting | Default | |
|---|---|---|
| `Email__Provider` | `Pickup` | `Smtp` in production. `Pickup` writes `.eml` files to `Email__PickupDirectory` (`storage/mail`), so development sends nothing |
| `Email__Host`, `Email__Port`, `Email__Security` | —, 587, `Auto` | the institute's mail server; `Security`: Auto, StartTls, SslOnConnect, None |
| `Email__Username`, `Email__Password` | — | secrets |
| `Email__FromAddress`, `Email__FromName`, `Email__ReplyTo` | `no-reply@aiaetar.com`, AIAETAR, `info@aiaetar.com` | |
| `Email__DailyLimit` | 450 | the mail server's daily allowance |
| `Urls__Site`, `Urls__Admin`, `Urls__Api` | `https://aiaetar.com`, `https://admin.aiaetar.com`, `https://api.aiaetar.com` | where links in emails point (shared with QR codes; see `backend/README.md`) |
| `Email__InstituteAddress`, `Email__ContactEmail` | Hurghada, Egypt; `info@aiaetar.com` | the footer |
| `Payments__InstaPayNumber`, `Payments__InstaPayAccountName` | empty | **waiting for the institute**; the email shows "—" until then |

**Deliverability (DNS, outside the code):** the sending domain needs SPF, DKIM and DMARC records for the institute's mail server (scope). Without them, Gmail and Outlook may file these emails as spam.

## Migration `AddNotifications`

The migration makes these changes:

- **New tables:** `EmailTemplates` and `EmailMessages`.
- **People:** new columns `EmailOptOut` and `EmailOptOutAt`.

## Development data

- **Templates:** all 15, from the catalogue.
- **Send log:** one message in each state:
  - sent (a certificate, and the CEO's digest);
  - waiting for a retry after a server error;
  - given up after 5 attempts;
  - skipped for a trainee who unsubscribed (that person is marked opted out).
- **Pickup:** in development every email lands as an `.eml` file in `Aiaetar.WebAPI/storage/mail/`, which opens in any mail app.

## Left for later

| What | Where it lands |
|---|---|
| Delivered / opened status (needs the mail provider's webhooks or a tracking pixel; plain SMTP only knows "accepted") | When the institute moves to a provider with webhooks, or R2 |
| WhatsApp templates | R2 |
| The pages behind the links: `/receipt/{token}`, `/verify/holder/{token}`, `/unsubscribe/{token}` on the site; `/set-password`, `/reset-password`, `/not-me` in the admin app | `web/`, `admin/` |
| Several API instances could each send the 8 AM digest or a reminder once in the same few minutes (the "already sent?" check isn't a lock) | When the API runs on more than one instance |
