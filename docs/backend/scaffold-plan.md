# Backend foundation plan (scaffold, before any feature)

Written against `backend/CLAUDE.md` and `backend/.claude/rules/dotnet_scaffold_prompt.md` (Phase 1 + Phase 2).

Status: **approved 2026-11-29 and scaffolded.** Approved choices:

- The rules replace the scope's modular-monolith shape.
- Redis runs from day one.
- Tests use FluentAssertions, pinned to 7.x.

Section 8 lists where the build differs from this plan and why.

`<Solution>` = `Aiaetar`. The solution lives in `backend/`.

---

## 1. Scope reconciliation

The scope (`docs/scope/AIAETAR-System-Scope.md`, section "المعمارية") was written before these rules were chosen. It described a modular monolith: 11 modules, one DB schema each, vertical slices with a mediator, Minimal APIs, an Outbox, Hangfire, and a separate worker host. The rules call for one pattern: a 4-project layered solution with services, controllers, a generic repository, Unit of Work, and specifications. Where the two disagree on technical shape, the rules win.

| Topic | Scope said | Plan follows the rules | Effect |
|---|---|---|---|
| Solution shape | `Modules/<X>/{Domain,Application,Infrastructure,Endpoints,Contracts}` | `Aiaetar.Data` → `Repository` → `Services` → `WebAPI` (+ `WebAPI.Tests`) | The 11 modules become **feature folders** inside each layer (`Services/CertificateService/`, `Controllers/CertificatesController.cs`, …). Splitting a module into its own service later means extracting its folders, not rebuilding it. |
| Request handling | Mediator + Command/Query handlers, Minimal APIs | `I<Feature>Service` + thin MVC controllers + `ServiceResult<T>` + `ResultActionResult<T>` | One pattern for every feature. No mediator package. |
| Cross-module events | Outbox per schema + worker delivery | No Outbox in R1. Multi-table writes use `IUnitOfWork` transactions (rule 7). Durable background work uses DB-backed job rows + `IHostedService` (T7). | One process, one database: a transaction already gives atomicity. An Outbox returns with R3 webhooks, when there's a real external consumer. |
| Background jobs | Hangfire in a separate `Aiaetar.Worker` host | `IHostedService` classes in `Services/BackgroundJobs/`, hosted by the API (T7) | One deployable in R1. Hangfire isn't in the rules' package list. Add it only if a concrete job needs what it gives (dashboard, cron) and T7 can't cover it. |
| Database layout | A schema per module | One `AiaetarDbContext`, default schema, one `IEntityTypeConfiguration` per entity | Rules: one DbContext. Tables can still carry a feature prefix if wanted. |
| Bilingual columns | `NameAr` + `NameEn` | `Name` (English, default) + `NameAr` (nullable), resolved to one DTO field by culture | Rule 8. The API default culture is `en`. Frontends send `Accept-Language: ar` for Arabic. |
| Concurrency | Postgres `xmin` token | `[ConcurrencyCheck] byte[] RowVersion` only where a contended write exists (certificate status, payment confirmation) | P2. |
| Redis | "Not needed in R1" | Redis from day one: `IDistributedCache` + Data Protection key ring | Required by the scaffold prompt and "Security". Adds one container on the VPS. |
| IDs | UUID v7 everywhere | Kept: `Guid` keys created with `Guid.CreateVersion7()` | The rules don't fix a key type (`TKey` is generic). UUID v7 keeps public verification from exposing counts. |
| Identity | Identity + JWT + 2FA, per-user permissions | Kept: ASP.NET Core Identity (`IdentityUser<Guid>`) + JWT + built-in TOTP 2FA. Permissions are policy-based (`PermissionRequirement`) | Delivered as the first feature, after the foundation. |

## 2. Phase 1 answers

| Question (scaffold prompt) | Answer | Source |
|---|---|---|
| .NET SDK | **.NET 10 (LTS)**, `net10.0`. The SDK isn't installed in this cloud container yet; installing it is step 1 after approval. | Scope + rules ("latest stable LTS") |
| Clean `dotnet new`? | Yes. `backend/` has only the rule files. | — |
| Database | **PostgreSQL** + `Npgsql.EntityFrameworkCore.PostgreSQL` | Scope |
| Auth store | **ASP.NET Core Identity** backing JWT. No external IdP. | Scope |
| SignalR in the first release? | **No.** The live bell and bulk-issue progress are R2 in the scope. In R1 the UI polls. `Hubs/` and `AllowCredentials()` CORS come together in R2. | Scope ("الإشعارات") |

## 3. Tree after scaffolding

```text
backend/
├── Aiaetar.slnx
├── Directory.Build.props          # net10.0, Nullable + ImplicitUsings enable, LangVersion latest
├── .editorconfig
├── Dockerfile
├── docker-compose.dev.yml         # postgres + redis for local dev
├── README.md                      # commands, user-secrets, migrations (edge case 3)
├── Aiaetar.Data/
│   ├── Contexts/AiaetarDbContext.cs
│   ├── Entities/                  # empty (README.md with conventions)
│   ├── Configurations/            # empty
│   └── Enums/                     # empty
├── Aiaetar.Repository/
│   ├── Interfaces/IGenericRepository.cs
│   ├── Interfaces/IUnitOfWork.cs
│   ├── Repositories/GenericRepository.cs
│   ├── Repositories/UnitOfWork.cs
│   └── Specifications/{ISpecification,BaseSpecification,SpecificationEvaluator}.cs
│       └── Paginated/{PaginationSpecification,PagedResult}.cs
├── Aiaetar.Services/
│   ├── Helper/ServiceResult.cs
│   ├── Helper/ErrorCodes.cs
│   └── Resources/{SharedResource.cs, SharedResource.en.resx, SharedResource.ar.resx}
├── Aiaetar.WebAPI/
│   ├── Program.cs
│   ├── appsettings.json, appsettings.Development.json, appsettings.Production.json
│   ├── Properties/launchSettings.json
│   ├── Middleware/{ExceptionMiddleware,NotFoundException,ValidationException,SecurityHeadersMiddleware}.cs
│   ├── Helpers/{ResultActionResult,ServiceRegistration,MockDataSeeder,IdentitySeeder,ConnectionStringResolver}.cs
│   ├── Settings/{JwtSettings,CorsSettings,RateLimitingSettings}.cs
│   └── Extensions/{IdentityServiceExtension,CacheServiceExtension,ObservabilityServiceExtension,RateLimitingExtension,SwaggerServiceExtension}.cs
└── Aiaetar.WebAPI.Tests/
    └── Architecture/ArchitectureLayeringTests.cs
```

`IdentitySeeder` (roles + first super admin, every environment) and the `User` entity come with the Identity feature, not the foundation.

## 4. File-by-file plan

Lifetimes follow the table in `backend/CLAUDE.md` "Dependency injection".

### Solution root

| File | Responsibility | Depends on |
|---|---|---|
| `Aiaetar.slnx` | Lists the 5 projects | — |
| `Directory.Build.props` | `TargetFramework=net10.0`, `Nullable=enable`, `ImplicitUsings=enable`, `LangVersion=latest` for every project, so no project can drift | — |
| `.editorconfig` | File-scoped namespaces, `var` for apparent types, using order `System` → `Microsoft` → third-party → `Aiaetar`, naming rules (PascalCase / camelCase / `_camelCase`) at `suggestion` | — |
| `Dockerfile` | Multi-stage `dotnet publish` of `Aiaetar.WebAPI`. Copies the whole publish folder, so `ar/Aiaetar.Services.resources.dll` ships (edge case 10). Non-root user. | — |
| `docker-compose.dev.yml` | `postgres:17` + `redis:7` with throwaway local passwords and named volumes. MinIO joins when the Files feature needs it. | — |
| `README.md` | Commands from CLAUDE.md, bound to `Aiaetar`, plus the `--project Aiaetar.Data --startup-project Aiaetar.WebAPI` note | — |

### `Aiaetar.Data` (`Microsoft.NET.Sdk`)

Packages: `Microsoft.EntityFrameworkCore`, `Npgsql.EntityFrameworkCore.PostgreSQL`, `Microsoft.EntityFrameworkCore.Tools`, `Microsoft.AspNetCore.Identity.EntityFrameworkCore`.

| File | Responsibility |
|---|---|
| `Contexts/AiaetarDbContext.cs` | Plain `DbContext` in the foundation. It becomes `IdentityDbContext<User, Role, Guid>` in the Identity feature, which is when the first migration (`InitialCreate`) is added. `OnModelCreating` only calls `ApplyConfigurationsFromAssembly`. No query logic. |
| `Entities/README.md` | Conventions: `Guid Id = Guid.CreateVersion7()`; `required` for mandatory scalars (edge case 8, chosen once: `required` everywhere); `CreatedAt`/`UpdatedAt` UTC; `DeletedAt` only for soft-deleted entities; `RowVersion` only for contended writes; text fields as `X` + `XAr`; relationships and indexes only in `Configurations/`. |

### `Aiaetar.Repository` (`Microsoft.NET.Sdk`, references Data)

| File | Responsibility | Lifetime |
|---|---|---|
| `Interfaces/IGenericRepository.cs` | The exact signature from the scaffold prompt | — |
| `Repositories/GenericRepository.cs` | EF implementation; `AsNoTracking()` on list reads | Scoped (open generic) |
| `Interfaces/IUnitOfWork.cs`, `Repositories/UnitOfWork.cs` | `Repository<TEntity,TKey>()` (cached per UoW), `SaveChangesAsync`, `BeginTransactionAsync`/`CommitAsync`/`RollbackAsync` (rollback + rethrow). Later home of atomic ops such as the per-template yearly serial counter (`TRN-001-2026-00045`), which fits rule 3 exactly. | Scoped |
| `Specifications/ISpecification.cs`, `BaseSpecification.cs`, `SpecificationEvaluator.cs` | Criteria, includes, ordering, paging, `AsSplitQuery` flag | — |
| `Specifications/Paginated/PaginationSpecification.cs`, `PagedResult.cs` | Per P1-pagination: page index/size with a max page size clamp, total count | — |

### `Aiaetar.Services` (`Microsoft.NET.Sdk`, references Repository)

Packages: `FluentValidation.AspNetCore`, `AutoMapper.Extensions.Microsoft.DependencyInjection`. For AutoMapper, check the current license and the vulnerability scan at install time. The scaffold prompt's last step covers substituting or pinning a flagged package.

| File | Responsibility |
|---|---|
| `Helper/ServiceResult.cs` | `ServiceResult<T>` + `ServiceResult`, exactly the envelope in CLAUDE.md, including the `ErrorCode` on every failure factory |
| `Helper/ErrorCodes.cs` | Only the two fixed codes: `Validation.Failed`, `Server.Error`. Feature codes are their resource keys. |
| `Resources/SharedResource.cs` | Empty marker class |
| `Resources/SharedResource.en.resx`, `.ar.resx` | Seeded with the foundation's own keys only (`Validation.Failed`, `Server.Error`, `Resource.NotFound`, `Auth.Unauthorized`, `Auth.Forbidden`, `RateLimit.Exceeded`), in both languages |

### `Aiaetar.WebAPI` (`Microsoft.NET.Sdk.Web`, references Services)

Packages: `Microsoft.EntityFrameworkCore.Design`, `Microsoft.AspNetCore.Authentication.JwtBearer`, `System.IdentityModel.Tokens.Jwt`, `Serilog.AspNetCore`, the four `OpenTelemetry.*` packages, `Asp.Versioning.Mvc`, `Asp.Versioning.Mvc.ApiExplorer`, `Microsoft.AspNetCore.OpenApi`, `NSwag.AspNetCore`, `Microsoft.Extensions.Caching.StackExchangeRedis`, `Microsoft.AspNetCore.DataProtection.StackExchangeRedis`. `Polly` is held back until the first outbound HTTP integration, because of the dependencies rule.

| File | Responsibility | Lifetime |
|---|---|---|
| `Middleware/ExceptionMiddleware.cs` | The one error boundary. `ValidationException` → 422, `NotFoundException` → 404, everything else → 500. Detail only in Development. Writes `ServiceResult<string>` JSON. | Middleware |
| `Middleware/NotFoundException.cs`, `ValidationException.cs` | Typed exceptions for the middleware | — |
| `Middleware/SecurityHeadersMiddleware.cs` | `nosniff` + `X-Frame-Options: DENY` always; CSP only outside Development | Middleware |
| `Helpers/ResultActionResult.cs` | The only `IActionResult` wrapper (generic + non-generic) | — |
| `Helpers/ServiceRegistration.cs` | `AddApplicationServices()`: UoW, open-generic repository, AutoMapper, FluentValidation auto-validation, API versioning (`v1`, URL segment `/api/v1/...`), authorization policy registration. No SignalR. | — |
| `Helpers/MockDataSeeder.cs` | `SeedAsync(AiaetarDbContext)`, empty orchestrator, Development only | static |
| `Helpers/ConnectionStringResolver.cs` | `ConnectionStrings:AiaetarDB` → else `DATABASE_URL` (URI parsed to keyword=value), appends `Minimum Pool Size=5;Maximum Pool Size=100`, masks the password for the startup log (edge case 1, Coolify) | static |
| `Settings/JwtSettings.cs`, `CorsSettings.cs`, `RateLimitingSettings.cs` | Typed options bound from config | `IOptions<T>` |
| `Extensions/IdentityServiceExtension.cs` | JWT bearer validation (issuer, audience, key from config/secrets). Lockout 5 tries / 15 min / new users. Identity store wiring is completed in the Identity feature. | — |
| `Extensions/CacheServiceExtension.cs` | `IConnectionMultiplexer` (Singleton) + `AddStackExchangeRedisCache`, instance prefix `aiaetar:` | Singleton |
| `Extensions/ObservabilityServiceExtension.cs` | OpenTelemetry traces (ASP.NET Core, HttpClient, EF Core) + metrics, OTLP exporter via `OTEL_EXPORTER_OTLP_ENDPOINT`. Seq from the scope can receive OTLP; if the endpoint is empty it does nothing. | — |
| `Extensions/RateLimitingExtension.cs` | `General` policy (per IP), `AuthPolicy` (5 / 60 s, login, 2FA, refresh, reset), and **`VerifyPolicy`** for the public verification endpoint (scope: abuse protection; Turnstile after 5 failures is a feature-level addition). No exemptions in R1: InstaPay is manual, so there are no inbound webhooks (edge case 6). | — |
| `Extensions/SwaggerServiceExtension.cs` | NSwag, one document per API version, exactly the snippet in the prompt | — |
| `Program.cs` | The pipeline order from the scaffold prompt, unchanged. CORS lists explicit origins from `Cors:AllowedOrigins`: the public site and the admin domain. No `AllowAnyOrigin`. | — |
| `appsettings.json` | Shape only: empty connection string, `Jwt` issuer/audience with no key, `Redis:ConnectionString` empty, `Cors:AllowedOrigins`, `RateLimiting` defaults | — |
| `appsettings.Development.json` | Localhost Postgres/Redis matching `docker-compose.dev.yml` throwaway credentials; `http://localhost:3000` and `:3001` origins. The JWT key is still in user-secrets. | — |

### `Aiaetar.WebAPI.Tests` (references all four)

Packages: `xunit`, `Moq`, `FluentAssertions` (check the license; v8 is commercial, so pin 7.x or use `Shouldly`, your choice at install), `Bogus`, `Microsoft.AspNetCore.Mvc.Testing`, `Microsoft.EntityFrameworkCore.Sqlite`, `Testcontainers.PostgreSql`, `Testcontainers.Redis`, `NetArchTest.Rules`. `NBomber` is held back until the first auth/payment load test.

> **2026-11-30:** `Moq`, `Bogus`, `Testcontainers.PostgreSql` and `Testcontainers.Redis` were removed from the test project because nothing used them (CLAUDE.md "Dependencies rule"). Add each back with the first test that needs it: a Testcontainers test for behaviour SQLite can't reproduce (e.g. the `ON CONFLICT` serial counter), a Moq test for a unit with a real collaborator to fake. `Bogus` is still referenced by `Aiaetar.WebAPI` for `MockDataSeeder`.

| File | Responsibility |
|---|---|
| `Architecture/ArchitectureLayeringTests.cs` | Whole-solution rule 1 (Data ↛ Repository/Services/WebAPI, Repository ↛ Services/WebAPI, Services ↛ WebAPI, controllers ↛ `Aiaetar.Data.Contexts`) and rule 4 (`*.Dtos` ↛ EF Core / `Aiaetar.Data.Entities`) |

## 5. Edge cases

| # | Resolution |
|---|---|
| 1 | `ConnectionStringResolver`: config → `DATABASE_URL` (Coolify) → masked log line |
| 2 | Only stateless or thread-safe singletons (Redis multiplexer, options). Hosted services take `IServiceScopeFactory`. |
| 3 | Stated in `backend/README.md` and CLAUDE.md commands |
| 4 | No SignalR in R1. Explicit origin list from day one anyway. |
| 5 | Both `UseExceptionHandler("/error")` and `ExceptionMiddleware`, as layered in the prompt |
| 6 | Three policies (General, Auth, Verify). No webhook exemptions in R1. |
| 7 | `EnableRetryOnFailure` stays off |
| 8 | `required` for mandatory scalars on every entity |
| 9 | `Database.Migrate()` only inside `IsDevelopment()`. Production runs `dotnet ef database update` (or a migration bundle) as a Coolify deploy step. |
| 10 | Dockerfile copies the full publish output; a test asserts an `ar` resource resolves |
| 11 | `MockDataSeeder` after `Migrate()` in the same Development block; every seed method checks existence first |

## 6. After the foundation: first features (R1a)

Each follows `dotnet_feature_prompt.md` (entity, configuration, specs, service, DTOs, validators, controller, seed, tests):

1. **Identity: done 2026-11-29**, see [`identity.md`](identity.md). Covers `User`, role templates, per-user permissions, JWT + rotating refresh tokens, TOTP 2FA, remember-me (24 h), lockout and `IdentitySeeder`. Still to do: the NBomber load test on login.
2. **People: done 2026-11-29**, see [`people.md`](people.md). Covers the person registry with roles, AES-256-GCM encrypted national ID / passport / mobile with HMAC search, a duplicate ID linking to the existing person, and birth date and gender from the national ID.
3. **Programs: done 2026-11-30**, see [`programs.md`](programs.md). Covers programs and modules, open and facility cohorts, registration with discounts, and InstaPay receipts confirmed one at a time or in bulk with a 2FA code (step-up). A facility's single payment covers its whole cohort, and the public catalog is cached.
4. **Certificates: done 2026-11-30**, see [`certificates.md`](certificates.md). Covers the 20 templates, drafts with snapshots, approval with separation of duties and step-up, atomic serials, verification codes, bulk approval, corrections (v2), suspension and revocation, and delegation. **The PDF, signature and MinIO storage are the next feature.**
5. **Verification: done 2026-11-30**, see [`verification.md`](verification.md). Also PDF + Files, see [`files-and-pdf.md`](files-and-pdf.md).
6. **Notifications (email): done 2026-11-30**, see [`notifications.md`](notifications.md).
7. **Audit: done 2026-12-01**, see [`audit.md`](audit.md).

### R1b (after R1a, per the scope's split)

1. **Facilities: done**, see [`facilities.md`](facilities.md). The registry, the facility holder on a certificate, and
   the 11 organisation templates switched on. Still to do: contact people, logo upload, and the contracts module (R2).
2. **Badges register**, **the other documents**, **the printed CERT-F04 approval minutes**, **the journal with its public
   pages**: not built yet.

## 7. Approval (done)

1. The scope reconciliation in section 1. The rules replace the modular-monolith shape.
2. Redis as a day-one container on the VPS.
3. The test assertion library (FluentAssertions 7.x pinned, or Shouldly).

After approval: install the .NET 10 SDK, run `dotnet new` for the 5 projects, write the files above, run `dotnet build` + `dotnet test` + `dotnet list package --vulnerable --include-transitive`, and update section "المعمارية" of the scope doc to match.

## 8. As built: differences from the plan

Found while installing packages and running the vulnerability scan, which the scaffold prompt requires before writing code:

| Plan said | Built | Why |
|---|---|---|
| AutoMapper | **No mapping library.** Each service maps explicitly (allowed by CLAUDE.md: "AutoMapper or manual"). | The last free AutoMapper (14.0.0) has 3 high-severity advisories (GHSA-rvv3-g6hj-g44x, GHSA-gpwp-5797-mjff, GHSA-6vhm-j9h7-f9gh). The fixed versions (15+) need a paid license. |
| `FluentValidation.AspNetCore` auto-validation | `FluentValidation.DependencyInjectionExtensions` + `Helpers/FluentValidationFilter.cs` | The package is marked deprecated (legacy). The filter runs every registered validator before the action and throws `ValidationException`, which `ExceptionMiddleware` maps to 422. Same behavior, no deprecated package. |
| xunit 2 | xunit.v3 on Microsoft.Testing.Platform (`global.json`) | xunit 2 is deprecated, and .NET 10's `dotnet test` no longer runs VSTest. |
| `Microsoft.AspNetCore.OpenApi` | Removed | NSwag generates the docs, so the package had no call site (dependencies rule). |
| `coverlet.collector` | Removed | VSTest-only, so it does nothing under the new runner. Add coverage when CI exists. |
| `OpenTelemetry.Instrumentation.EntityFrameworkCore` | `1.21.0-beta.2` | It has never shipped a stable release. This beta matches the other OpenTelemetry packages (1.21.0). |
| Microsoft packages "latest" | Pinned to 10.0.x (Npgsql 10.0.4) | The latest is 11.0, which needs .NET 11 (STS). We stay on .NET 10 LTS. |
| — | `UseForwardedHeaders` first in the pipeline, trusting only private networks | Behind Coolify's proxy every request would otherwise come from the proxy's IP, and per-IP rate limiting would throttle all users together. |
| — | Fallback authorization policy: authenticated user | Secure by default. A public endpoint must say `[AllowAnonymous]` with a comment explaining why (feature prompt Rule 6). |
| — | `GET /health` (anonymous, no rate limit) and `Controllers/ErrorController.cs` (`[ApiVersionNeutral]`) | Liveness for Coolify, and the target `UseExceptionHandler("/error")` needs. |
| — | `Settings/` folder for typed options; `.dockerignore` | Typed settings classes from the pipeline-order list need a home. |

Verified on 2026-11-29:

- `dotnet build`: 0 warnings.
- `dotnet test`: 14/14 pass. Covers:
  - layering rules 1 and 4;
  - en/ar resources for every foundation key;
  - `/health`;
  - the security headers;
  - an Arabic `ServiceResult` from `/error`.
- `dotnet list package --vulnerable --include-transitive`: none.
- `dotnet list package --deprecated`: none.
- A real Development run against Postgres 16 and Redis:
  - the database was created and migrations applied;
  - Swagger returned 200;
  - a protected route returned 401;
  - the password was masked in the startup log.
- `dotnet publish` output contains `ar/` and `en/` satellites.
- The Dockerfile hasn't been built yet: there was no Docker daemon in the build environment. The Dockerfile fails its own build if `ar/` is missing.

### Identity feature: differences from the scaffold

| Change | Why |
|---|---|
| Database migration and seeding moved from inline `Program.cs` code to `Helpers/DatabaseInitializer.cs`, an `IHostedService` registered in the pipeline's "HostedServices" slot | It still migrates and seeds mock data only in Development (edge cases 9 and 11). As a hosted service, integration tests can swap it for an in-memory SQLite schema. |
| `IdentitySeeder` (role templates + the first CEO) runs in every environment | It is real data the app needs, as CLAUDE.md "Development Data Seeding" describes. |
| `SharedResource.resx` is the neutral (English) file; `SharedResource.ar.resx` is the Arabic satellite | A request whose culture isn't set yet falls back to English text instead of the raw key. |
| `Helpers/RequestCultureResolver.cs` | `UseRateLimiter` and `ExceptionMiddleware` sit before `UseRequestLocalization` (scaffold order). They resolve the caller's language themselves, so 429 and 500 answers are in Arabic too. |
| `Authorization/` folder (permission requirement, handler, 401/403 envelope) | One policy per permission. The handler checks live state, as feature prompt Rule 6 requires when a claim can go stale. |
| `Bogus` referenced by `Aiaetar.WebAPI` | For `MockDataSeeder`, which CLAUDE.md says should use it. It's only called in Development. |
| Local `dotnet-ef` tool (`dotnet-tools.json`) | Run `dotnet tool restore` once, then the migration commands in the README. |

### People feature: differences

| Change | Why |
|---|---|
| `Aiaetar.Data/Security/`: `IFieldEncryptor`, `AesGcmFieldEncryptor`, `[Encrypted]` + `EncryptedStringConverter` | The scope's column-level encryption ("EF value converter, key outside the database"). The DbContext applies the converter to every `[Encrypted]` property, so the next personal-data column only needs the attribute. |
| All `Guid` primary keys are `ValueGenerated.Never` (set in `AiaetarDbContext`) | Keys are UUID v7 created in code. Without this, EF treats a new child added to a loaded entity's collection as an existing row and updates instead of inserting. |
| `PaginationSpecification`: 25 rows by default, 100 maximum | The scope's table rule (25 by default, with 50 or 100 on offer), replacing P1's 10/50. |
| `MockDataSeeder.SeedAsync(context, encryptor)` | Seeding encrypted columns and their hashes needs the encryptor. |

### Programs feature: differences

| Change | Why |
|---|---|
| The entity is `TrainingProgram` (table `Programs`) | `Program` collides with the API's own `Program` class, which `WebApplicationFactory<Program>` uses. |
| `Services/StepUpService/` | The scope's step-up rule: approve, revoke, confirm payment and export each ask for the 2FA code again. Shared by every feature that needs it. |
| Three services in one `ProgramService/` folder (programs, cohorts, enrollments) | One feature area, as the scope's Programs module. Each service still has its own interface. |
| `[ConcurrencyCheck] RowVersion` on `Cohort` and `Enrollment` | P2: payment decisions and contract confirmation are contended writes. |
| `ExecuteUpdate` for the contract payment on `IUnitOfWork` | One statement marks a whole cohort paid (Architecture rule 3). |
| Validators and DTOs split to one file per class; unused usings removed; using order restored (System → Microsoft → third-party → Aiaetar) | Code-quality rules. `dotnet format` sorts usings alphabetically, so after running it, the order must be restored. |

### Facilities feature: differences

| Change | Why |
|---|---|
| The holder is two nullable foreign keys (`PersonId`, `FacilityId`) instead of the scope's `HolderType` + `HolderId` | EF cannot enforce a polymorphic key, and the two real foreign keys keep referential integrity and the existing queries. The API still exposes `holderType` as a string, so clients see the scope's shape. |
| `IsActive` instead of `DeletedAt` for retiring a facility | A retired facility keeps its register and its issued certificates; a soft delete would hide it from the very lookups that must still find it. |

### Certificates feature: differences

| Change | Why |
|---|---|
| `IGenericRepository.ListAllWithSpecForUpdateAsync` (tracked) | Bulk approval changes a batch of certificates with their versions and events. A tracked load in one query avoids N+1 (rule 11) and is generic, not entity-specific (rule 3). |
| `IUnitOfWork.NextCertificateSerialAsync`: one `INSERT … ON CONFLICT … RETURNING` | An atomic counter that can't be expressed as a specification. It runs inside the approval transaction. |
| `Fields` and `Warnings` stored as JSON columns (`JsonColumn.AsJson`) | Template fields vary per template. A new template needs no migration (scope: FieldsSchema in jsonb). |
| Template catalog in code, seeded in every environment (`CertificateTemplateSeeder`) | The 20 templates are real reference data, like role templates. |
| Delegation in `PermissionService` | A live delegation adds `certificates.approve`. The cache lifetime ends at the next delegation boundary. |
