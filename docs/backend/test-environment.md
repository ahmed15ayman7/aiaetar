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
