# Audit log (Audit feature)

Status: **done** in `backend/`. Covered by 5 integration tests, and run against Postgres: changes recorded, values masked, and the append-only trigger refusing UPDATE, DELETE and TRUNCATE.

## What is recorded

| Kind | How | Entry |
|---|---|---|
| Every row added, changed or deleted | automatically, by `AuditInterceptor` inside the same `SaveChanges`, so the change and its record commit together | `Created` / `Updated` / `Deleted`, the entity and its id, and each changed field's `[before, after]` |
| Successful sign-in | `AuthService` | `SignedIn`, with the authentication level |
| Failed sign-in | `AuthService` | `SignInFailed`, with the reason: unknown email (and the email typed), wrong password, wrong two-factor code, locked out, account deactivated |
| Reveal of an ID number or phone | `PeopleService` | `SensitiveDataRevealed` on the person |
| Permission and role changes | automatically, as `UserPermission` / `UserRole` rows | `Created` / `Deleted` |

Every entry carries:

- **Who:** the user. Null means the system (background jobs, startup) or an anonymous caller.
- **When**, and **the IP**.
- **The operation:** an `OperationId` shared by everything one request saved, so a bulk approval of 50 certificates reads as one operation (scope).

## What it leaves out, and why

| Not recorded | Reason |
|---|---|
| Sensitive values (`[Encrypted]` fields: ID numbers, phones, email bodies; every `…Hash`) | **masked** as `•••`: the trail shows that they changed, never the value |
| `UpdatedAt`, `RowVersion`, security and concurrency stamps, `LastLoginAt`, `LastUsedAt`, `AccessFailedCount`, `SearchText`, normalized names | change on every save or derive from other fields |
| Sessions, refresh tokens, the email outbox, verification attempts, serial counters, Identity token tables | bookkeeping, or logs of their own (sign-ins are recorded as events instead) |
| Bulk SQL statements (`ExecuteUpdate`, the serial counter, ending sessions) | they bypass `SaveChanges`. The changes that cause them are recorded instead: the cohort row for a contract payment, the user row for a deactivation |

## Append-only

A Postgres trigger (migration `AddAuditLog`) refuses `UPDATE`, `DELETE` and `TRUNCATE` on `AuditEntries` for every account, the application's own and the database owner included. This is stronger than the scope's "the application's DB user has no UPDATE or DELETE", and needs no grants set up per server.

The one way past it is dropping the trigger, which takes the table owner's rights and is itself visible. For a stricter setup in production, the application can run as a role that doesn't own the tables.

## Reading it

`GET /api/v1/audit` (`audit.view`, held by the CEO and the quality manager), newest first. Filters:

- `actorId`;
- `action` (e.g. `SignInFailed`);
- `entity` and `entityId`: a record's own "السجل" tab, e.g. `?entity=Certificate&entityId=…`;
- `operationId`: everything one request did;
- `from`, `to` (whole UTC days).

Each entry carries the actor's name in the request's language.

## Development data

Seeding goes through the interceptor, so every seeded row is already in the trail, recorded as the system. `MockDataSeeder.SeedAuditAsync` adds the events nothing else produces:

- a sign-in;
- a failed sign-in from an unknown email;
- a wrong password, then a lock-out;
- a reveal.

## Left for later

| What | Where it lands |
|---|---|
| Recording exports (filters and row count) | With the first export (reports, R1 Excel) |
| Linking each operation to its manual procedure code (CERT-P01) | When the manual's procedure codes are mapped |
| Archiving old entries (the table only grows) | When its size matters; partitioning by month fits the append-only design |
