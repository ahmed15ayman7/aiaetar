# AIAETAR Backend (.NET 10)

ASP.NET Core API for the AIAETAR platform. The foundation is in place: layers, error boundary, localization (en/ar), auth plumbing, caching, rate limiting, observability, and architecture tests. No feature code yet; the first feature is Identity (see [`../docs/backend/scaffold-plan.md`](../docs/backend/scaffold-plan.md) section 6).

- How to build anything here: [`CLAUDE.md`](CLAUDE.md) (`<Solution>` = `Aiaetar`)
- Adding a feature: [`.claude/rules/dotnet_feature_prompt.md`](.claude/rules/dotnet_feature_prompt.md) + [`.claude/templates/`](.claude/templates/)
- What to build: [`../docs/scope/AIAETAR-System-Scope.md`](../docs/scope/AIAETAR-System-Scope.md)

```text
Aiaetar.Data         → entities, EF configurations, DbContext, migrations
Aiaetar.Repository   → generic repository, unit of work, specifications
Aiaetar.Services     → services, DTOs, validators, background jobs, en/ar resources
Aiaetar.WebAPI       → controllers, middleware, DI wiring
Aiaetar.WebAPI.Tests → architecture, unit, integration tests
```

## Run locally

Needs the .NET 10 SDK, plus Postgres and Redis.

1. Start Postgres and Redis. The throwaway credentials match `appsettings.Development.json`.

   ```bash
   docker compose -f docker-compose.dev.yml up -d
   ```

2. Set the JWT signing key once. It's a secret, so it never goes in appsettings.

   ```bash
   dotnet user-secrets set "Jwt:Key" "$(openssl rand -base64 48)" --project Aiaetar.WebAPI
   ```

3. Run the API.

   ```bash
   dotnet run --project Aiaetar.WebAPI --launch-profile http
   ```

What you get:

- **API:** http://localhost:5200
- **Swagger:** http://localhost:5200/swagger
- **Health check:** http://localhost:5200/health

In Development, startup applies migrations and seeds mock data automatically. Other environments never do either.

## Migrations

`Aiaetar.Data` owns the model, and `Aiaetar.WebAPI` is the startup project. Both flags are always needed.

```bash
dotnet ef migrations add <Name> --project Aiaetar.Data --startup-project Aiaetar.WebAPI
```

```bash
dotnet ef database update --project Aiaetar.Data --startup-project Aiaetar.WebAPI
```

Production applies migrations as an explicit deploy step, never on boot.

## Tests

```bash
dotnet test
```

`global.json` opts into Microsoft.Testing.Platform, which .NET 10's `dotnet test` requires for xunit v3.

## Before every release

```bash
dotnet list package --vulnerable --include-transitive
```

## Configuration in deployed environments (Coolify)

Set these as environment variables. None of them belong in appsettings files.

| Variable | Value |
|---|---|
| `DATABASE_URL` or `ConnectionStrings__AiaetarDB` | Postgres connection |
| `Redis__ConnectionString` | e.g. `redis:6379` |
| `Jwt__Key` | at least 32 random bytes |
| `Cors__AllowedOrigins__0`, `__1` | public site and admin URLs |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | optional, e.g. Seq's OTLP endpoint |

The container listens on port 8080. Build it with `docker build -t aiaetar-api .` from this folder.
