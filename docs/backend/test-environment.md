# Test environment

Staff switch between live data and a test database with the button beside the language picker in the admin.

## What is where

- **Always live:** accounts, sign-in and sessions, passkeys and 2FA, permissions, institute settings, partner keys.
  Their controllers carry `[LiveData]`, and their services take the keyed `"live"` `IUnitOfWork`. The Identity stores
  (`HashedRecoveryCodeUserStore`, `LiveRoleStore`) read the live context too.
- **Follows the switch:** everything else (programmes, cohorts, people, facilities, certificates, documents, the
  journal, expenses, the library, audit, in-app notifications).
- **Never goes out from test:** emails and webhooks are queued in the test database, and only the live database's queue
  is sent. Test certificate PDFs and bulk-issue uploads are processed, so they can be checked.
- **The public site and partners** only ever read live data. The API refuses the test header from anonymous callers and
  API keys (`Environment.TestNotAllowed`).

## How a request picks a database

The admin's BFF sends `X-Aiaetar-Environment: test`, but only when the user switched to test (cookie `aiaetar_env`)
and has a session. `DataEnvironment` (scoped) decides from the header and the endpoint, and the plain
`AiaetarDbContext` follows it. The data services' cache (`[FromKeyedServices("data")]`) prefixes test keys with `test:`.

Some test rows point at an account (a notification, a bulk-issue upload), so `TestUserMirror` copies the account rows
into the test database (without the password hash) on first use, then at most once a minute.

## Turning it on

Set `ConnectionStrings__AiaetarTestDB` to an empty database on the same server. Without it the switch doesn't show, and
a test request is refused (`Environment.TestUnavailable`) rather than written to live.

Apply the migrations to the test database at each deploy, the same way as the live one:

```bash
dotnet ef database update --project Aiaetar.Data --startup-project Aiaetar.WebAPI --connection "<test connection string>"
```

Development migrates it on startup and seeds the certificate and email templates in both databases.

## Activating in live data

`POST /api/v1/promotions/{programs|cohorts|people|facilities}/{id}`, sent from test (the admin shows the button only
there), copies the record into the live database with the same id, in one live transaction. Activating again
overwrites the live copy.

- A programme brings its modules; a cohort brings its programme (if live lacks it) and its trainers. Registrations and
  payments stay in test.
- A person brings their roles; a facility its fields. Referenced files are copied as rows (the stored bytes are shared).
- Refused when live already has a different record with the same programme/cohort code (`Promotion.CodeTaken`), the
  same national id (`Promotion.PersonTaken`) or the same commercial register (`Promotion.RegisterTaken`).
- A journal issue brings its pages and all its articles; an article brings its issue (pages only) when live lacks it.
  Both go live as they are in test, published or not, so they need `magazine.publish`. An article joins the live
  category with the same slug, or brings its own. Refused when live has another issue with the same number or month
  (`Promotion.IssueTaken`) or another article with the same slug (`Promotion.SlugTaken`).
- A certificate or document always lands as a **draft**: no serial or number, no QR, and it goes through live approval
  from the start. An approval made in test never counts in live. It brings its holder (person or facility) when live
  lacks them, and a certificate's template is matched by its code (each database has its own template rows). Its
  latest version's content becomes the live draft's version 1.
- Registrations stay in test, so a certificate takes the holder's registration in the same cohort in live, with the
  payment confirmed; a transcript takes a completed one. A template that needs a registration is refused without one
  (`Promotion.EnrollmentMissing`), and so is a second certificate for the same registration
  (`Promotion.CertificateExists`). Once live has approved it, activating again is refused (`Promotion.AlreadyIssued`);
  a live draft is replaced. Certificates need `certificates.draft`, documents `documents.draft`.
