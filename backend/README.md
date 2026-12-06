# AIAETAR Backend (.NET 10)

ASP.NET Core API for the AIAETAR platform. The foundation is in place: layers, error boundary, localization (en/ar), auth plumbing, caching, rate limiting, observability, and architecture tests. Features built so far:

- **Identity:** sign-in, 2FA, sessions, users and permissions; see [`../docs/backend/identity.md`](../docs/backend/identity.md).
- **People:** the person registry, with encrypted national ID / passport / mobile; see [`../docs/backend/people.md`](../docs/backend/people.md).
- **Programs:** programs, cohorts, registration and InstaPay payments; see [`../docs/backend/programs.md`](../docs/backend/programs.md).
- **Certificates:** the lifecycle (the 20 templates, drafts, approval, serials, corrections, suspension, revocation, delegation); see [`../docs/backend/certificates.md`](../docs/backend/certificates.md).

 The order of the next features is in [`../docs/backend/scaffold-plan.md`](../docs/backend/scaffold-plan.md), section 6.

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

2. Set the secrets once. They never go in appsettings.

   ```bash
   dotnet user-secrets set "Jwt:Key" "$(openssl rand -base64 48)" --project Aiaetar.WebAPI
   ```

   ```bash
   dotnet user-secrets set "Encryption:Keys:1" "$(openssl rand -base64 32)" --project Aiaetar.WebAPI
   ```

   ```bash
   dotnet user-secrets set "Encryption:HmacKey" "$(openssl rand -base64 32)" --project Aiaetar.WebAPI
   ```

3. Point the PDF renderer at a Chrome or Chromium binary (any recent one; the Docker image brings its own). Without it, approved certificates wait as `Pending` and the log says why.

   ```bash
   dotnet user-secrets set "Pdf:ChromiumPath" "/path/to/chrome" --project Aiaetar.WebAPI
   ```

4. Run the API.

   ```bash
   dotnet run --project Aiaetar.WebAPI --launch-profile http
   ```

What you get:

- **API:** http://localhost:5200
- **Swagger:** http://localhost:5200/swagger
- **Health checks:** http://localhost:5200/health/live (the process is up) and http://localhost:5200/health/ready (the database, Redis and file storage answer). `/health` stays as an alias of live. Every response carries `X-Correlation-Id`, the request id the logs use.

Uploaded files and PDFs go to `Aiaetar.WebAPI/storage/` (git-ignored), and every email is written there as an `.eml` file (`storage/mail/`) instead of being sent. Development signs PDFs with a temporary self-signed certificate.

In Development, startup applies migrations and seeds 29 sample accounts automatically, all with the password `Aiaetar-Dev-2026`, e.g. `ceo@dev.aiaetar.local` (2FA on; see `identity.md` for its authenticator key) and `it@dev.aiaetar.local`. Other environments never apply migrations or seed mock data. They only create the role templates, and the first CEO account from the `Seed__*` variables.

## Migrations

`Aiaetar.Data` owns the model, and `Aiaetar.WebAPI` is the startup project. Both flags are always needed. `dotnet-ef` is a local tool: run `dotnet tool restore` once.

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
| `Encryption__Keys__1`, `Encryption__HmacKey` | 32 random bytes each, base64. **Losing them makes national IDs and phones unreadable: back them up outside the server.** |
| `Cors__AllowedOrigins__0`, `__1` | public site and admin URLs |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | optional, e.g. Seq's OTLP endpoint |
| `Seed__AdminEmail`, `Seed__AdminPassword`, `Seed__AdminName`, `Seed__AdminNameAr` | first CEO account; used once, while no CEO exists |
| `Storage__Provider` | `S3` in production (the container can't write to its own folder) |
| `Storage__ServiceUrl`, `Storage__AccessKey`, `Storage__SecretKey` | MinIO, e.g. `http://minio:9000`; buckets `aiaetar-certificates`, `-receipts`, `-documents` are created on first use |
| `Signing__PfxBase64`, `Signing__PfxPassword` | the certificate signing PDFs (below). **Required: the API won't start without it.** |
| `Urls__Site`, `Urls__Admin`, `Urls__Api` | the public site, the admin app and this API (defaults `https://aiaetar.com`, `https://admin.aiaetar.com`, `https://api.aiaetar.com`). Every link the system sends is built from these; the API won't start with a malformed one. **Set `Urls__Site` before the first real certificate: it is printed in every QR code and must never change after.** |
| `Pdf__SignatoryName`, `Pdf__SignatoryTitle` | the signature line, if it changes |
| `Email__Provider`, `Email__Host`, `Email__Port`, `Email__Username`, `Email__Password` | `Smtp` and the institute's mail server (see `docs/backend/notifications.md` for every email setting). The domain also needs SPF, DKIM and DMARC |
| `Email__DailyLimit` | the mail server's daily allowance (default 450) |
| `Payments__InstaPayNumber`, `Payments__InstaPayAccountName` | printed in the registration email |
| `Verification__TurnstileSecretKey` | Cloudflare Turnstile secret for the human check after repeated failed verifications. Empty turns the check off: **set it in production** |

### The PDF signing certificate

Until the institute buys a CA-issued one, make a self-signed certificate once and keep the `.pfx` and its password somewhere safe outside the server. Changing it later is only a change of these two variables.

```bash
openssl req -x509 -newkey rsa:3072 -sha256 -days 1825 -nodes -keyout signing.key -out signing.crt -subj "/CN=AIAETAR Certificate Signing/O=AIAETAR/C=EG" -addext "keyUsage=critical,digitalSignature,nonRepudiation"
```

```bash
openssl pkcs12 -export -inkey signing.key -in signing.crt -out signing.pfx -passout pass:CHOOSE-A-PASSWORD
```

```bash
base64 -w0 signing.pfx
```

Put the output in `Signing__PfxBase64`, the password in `Signing__PfxPassword`, then delete `signing.key`.

The container listens on port 8080 and includes Chrome's headless shell for PDFs (pinned by the `CHROME_VERSION` build argument). Build it with `docker build -t aiaetar-api .` from this folder.
