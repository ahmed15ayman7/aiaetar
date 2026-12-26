# Migrations and the readiness probe

Migrations are a **deploy step applied by hand**, never something the app does outside Development. `DatabaseInitializer`
migrates in Development and seeds in every environment; in Production it seeds and leaves the schema alone. That is
deliberate and stays.

The cost of that choice showed up twice: a deploy shipped code ahead of its schema (the passkey endpoint, then the
registration pages), and both times the API looked healthy while the feature was dead, because readiness only asked
whether the database, Redis and file storage answered.

## What the guard does

`PendingMigrations.GetAsync` compares the migrations the assembly carries with `__EFMigrationsHistory`:

- no history table and a Postgres provider: every migration is reported (a database that has run nothing);
- no history table and any other provider: nothing is reported (the test host builds its schema with `EnsureCreated`);
- otherwise: the migrations in code that the history table does not have, in name order.

It only reads. `MigrationDriftHealthCheck` runs it as the `migrations` health check, so `/health/ready` answers `503`
with the names when anything is pending:

```
Unhealthy: migrations: 1 migration(s) pending: 20261226012904_AddRegistrationPages
```

`HealthResponse` writes that body: `Healthy` when everything answers (the same text the probe has always returned),
otherwise the failing checks with their reasons. `PendingMigrations.ReportWhenStarted` writes the same comparison to the
log once at startup, so the deploy's own log says it too.

## What it deliberately does not do

- It never applies a migration. `Migrate()` and `MigrateAsync()` appear only in Development's initializer and the
  end-to-end stack.
- It does not change `/health` or `/health/live`. Liveness stays "the process is up": failing it would restart the
  container in a loop, and a restart does not run a migration either. **A smoke check that should catch drift has to ask
  `/health/ready`.**
- It does not cache. Readiness costs one extra lookup against a table holding one row per migration per probe;
  the healthy path is unchanged otherwise.

## How it is tested

`Integration/MigrationDriftTests` builds a migration history by hand on the test host's SQLite database: every
migration applied except the newest, then asserts that `/health/ready` answers `503` and names exactly that one, and
that adding its history row makes the probe `Healthy` again. `Unit/HealthResponseTests` pins the body wording.

The Postgres branch (no history table at all) is not covered by an automated test: this machine has no Postgres server,
and the end-to-end stack is where a real Postgres runs. It is exercised for real by the gate's end-to-end step, which
starts the API on a freshly migrated Postgres and expects the probe to be healthy.

## When a deploy is red

1. Read the name from `/health/ready`.
2. Apply that migration by hand, in order, after a backup: `dotnet ef database update <name>` or the equivalent SQL.
3. Poll `/health/ready` again; it flips to `Healthy` on the next probe, no restart needed.
