# Sign-in and permissions (Identity feature)

Status: **done** in `backend/`. Covered by integration tests (`Aiaetar.WebAPI.Tests/Integration/Controllers/`) and run end to end against Postgres + Redis.

## How access works

- **Role template + exceptions.** A user has one role template (`Aiaetar.Services/Authorization/RoleTemplates.cs`, from the scope's R1 role matrix). Per-user grants add permissions and per-user denials remove them. The catalog of 22 permissions is in `Permissions.cs`.
- **Sessions are checked live too.** Every request checks that the token's session (`sid`) is still open, so signing out, revoking a session or a password change stops its access token at once.
- **Checked live on every request.** Each endpoint names one permission policy. `PermissionAuthorizationHandler` reads the user's effective permissions from Redis, falling back to the database. Every write that changes access clears that cache key. So a removed permission or a deactivated account stops working on the next request, not when the token expires.
- **Two-factor where the scope requires it.** Permissions marked `RequiresTwoFactor` are honoured only on a session that passed 2FA (`amr` claim = `mfa`). This covers:
  - issuing, approving and revoking certificates;
  - confirming payments;
  - managing users;
  - settings.

  This makes 2FA mandatory for the CEO, the certificates officer, the system administrator and any delegate. Other roles may turn it on.
- **Sensitive permissions:**
  - **Which ones:** approve, confirm payments, reveal national ID, export, audit log, delegate, and grant-sensitive.
  - **Who can change them:** only a holder of `users.grant-sensitive` (the CEO template) can grant or remove them. The same holds for assigning or removing a role that carries them, and for deactivating or resetting the 2FA of someone who holds them.
- **Nobody changes their own role, status or permissions.**

## Sessions

| Item | Value |
|---|---|
| Access token (JWT) | 15 minutes. Claims: `sub`, `email`, `name`, `sid` (session), `amr` (`pwd` or `mfa`) |
| Session without "remember me" | 8 hours, absolute |
| Session with "remember me" | 24 hours, absolute. Refreshing never extends it. |
| Refresh token | 64 random bytes, stored as a SHA-256 hash, rotated on every use |
| Reused refresh token | Treated as stolen: the whole session is revoked |
| 2FA challenge | 5 minutes, single use, 5 attempts, stored in Redis |
| Lockout | 5 wrong passwords or codes → 15 minutes |
| Rate limit on `/auth/*` | 5 requests per minute per IP |

The admin app (BFF) keeps the refresh token in an HttpOnly + Secure cookie and never exposes it to browser JavaScript.

## Endpoints (`/api/v1`)

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/auth/login` | public | email + password + `rememberMe` → tokens, or `status: TwoFactorRequired` + `challengeToken`. `twoFactorSetupRequired: true` means the session can only enrol in 2FA. |
| POST | `/auth/login/2fa` | public | `challengeToken` + `code` (or `recoveryCode`) → tokens |
| POST | `/auth/refresh` | public | rotate the refresh token |
| POST | `/auth/logout` | public | end the session of this refresh token |
| GET | `/auth/me` | signed in | profile, role, effective permissions, whether 2FA is on or required |
| POST | `/auth/change-password` | signed in | signs out every other session |
| GET | `/auth/2fa/setup` | signed in | shared key + `otpauth://` URI for the QR code |
| POST | `/auth/2fa/enable` | signed in | turns 2FA on with a code; returns 10 recovery codes and a new multi-factor session |
| POST | `/auth/2fa/disable` | signed in | refused when the user's permissions require 2FA |
| POST | `/auth/2fa/recovery-codes` | signed in | issues a new set of 10 recovery codes |
| GET | `/auth/sessions` | signed in | the user's live sessions, current one marked |
| DELETE | `/auth/sessions/{id}` | signed in | end one session |
| DELETE | `/auth/sessions` | signed in | sign out every other device |
| GET | `/users` | `users.manage` | search (name in both languages, email), `role`, `isActive`, paging |
| GET | `/users/{id}` | `users.manage` | details, grants, denials, effective permissions |
| POST | `/users` | `users.manage` | create with a role template and a temporary password |
| PUT | `/users/{id}` | `users.manage` | names, role, language, active |
| PUT | `/users/{id}/permissions` | `users.manage` | replace the user's grants and denials |
| POST | `/users/{id}/2fa/reset` | `users.manage` | lost phone: turns 2FA off and ends their sessions |
| GET | `/permissions` | `users.manage` | the permission catalog and role templates, localized |

## Second-factor rules

- An authenticator code works once. Typing the same code again inside its window is refused.
- Recovery codes are stored only as keyed hashes, and each works once.
- Wrong codes count toward the same lockout as wrong passwords (5 failures, 15 minutes). This holds across fresh sign-in challenges, and when turning 2FA off or issuing new recovery codes.
- A password reset email goes out at most once an hour per account.
- Turning 2FA off ends every other session of the account.
- Only a `users.grant-sensitive` holder may change the permission exceptions of someone who holds a sensitive permission.

Every response is a `ServiceResult` with a stable `errorCode`, including 401, 403 and 429. Clients branch on the `errorCode`, never on the message. Messages follow `Accept-Language` (`ar` or `en`).

## Accounts

- **Production:** the first CEO account is created once from the `Seed__AdminEmail`, `Seed__AdminPassword`, `Seed__AdminName` and `Seed__AdminNameAr` environment variables. Role templates are seeded in every environment.
- **Development:** 29 sample accounts, all with the password `Aiaetar-Dev-2026`:
  - one per role, e.g. `ceo@dev.aiaetar.local` and `it@dev.aiaetar.local`;
  - edge cases: deactivated, locked, English-only name, a 200-character name;
  - 18 more for paging.

  The CEO has 2FA on with the authenticator key `JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP`, which can be added to any authenticator app.

## Left for later features

| What | Where it lands |
|---|---|
| Temporary approval delegation | Certificates feature, next to approval |
| Re-entering the 2FA code for revoke and other sensitive actions (step-up) | Certificates feature, per action |
