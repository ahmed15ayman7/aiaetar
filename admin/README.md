# AIAETAR Admin

The staff dashboard: certificates (20 templates), approvals, badges, InstaPay payments, inbox, magazine, site content, users and permissions.

Status: **scaffolded**. What works:

- sign-in with 2FA;
- the 2FA enrolment that sensitive permissions require;
- the email-link pages (set or reset a password, "this wasn't me");
- the shell: sidebar by permission, language switch, sign-out.

The section screens come next, one by one. This app replaces the old admin pages inside `web/src/app/admin`, which stay live until it reaches parity.

- **Screens and flows:** [`../docs/design/prototype/`](../docs/design/prototype/) (open `index.html` in a browser).
- **Components and tokens:** [`../docs/design/design-system/`](../docs/design/design-system/).
- **Scope:** [`../docs/scope/AIAETAR-System-Scope.md`](../docs/scope/AIAETAR-System-Scope.md).

## How it talks to the backend

```text
browser ──(HttpOnly cookies)──▶ admin (Next.js) ──(Bearer token)──▶ backend /api/v1
         /api/session/*   sign-in, 2FA, sign-out: sets or clears the cookies, strips the tokens
         /api/backend/*   every other call, passed through with the access token
         proxy.ts         refreshes a token about to expire, once per refresh token
```

- **Tokens:** they never reach JavaScript. The access token (`aiaetar_at`) and refresh token (`aiaetar_rt`) are HttpOnly, SameSite=Lax cookies, `Secure` in production.
- **Refresh:**
  - `proxy.ts` refreshes the access token 30 s before it expires.
  - Requests that arrive together share one refresh. This matters because the backend revokes every session when a refresh token is used twice.
  - The single-flight is per process, so if more than one admin instance runs, route a user to the same one (sticky sessions).
- **Unsafe requests** from another origin are refused.
- **Headers:** the BFF forwards the locale as `Accept-Language`, plus the caller's IP and user agent, so the backend's audit log and sign-in alerts see the real client. In production, add the admin server's network to the backend's `ForwardedHeaders:KnownNetworks`, or the backend sees the BFF as the client.

## Run it

Prerequisites: Node 22, and the backend running (see `../backend/README.md`).

```bash
cp .env.example .env.local    # BACKEND_URL=http://localhost:5200
npm install
npm run dev                   # http://localhost:3001
```

Development accounts (seeded by the backend):

- **Email:** `<role>@dev.aiaetar.local`, for example `ceo@`, `editor@` or `it@`.
- **Password:** `Aiaetar-Dev-2026`.
- **The CEO's 2FA key:** `JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP` (add it to any authenticator app).

| Variable | Default | |
|---|---|---|
| `BACKEND_URL` | `http://localhost:5200` | the API, reached from the server only |

## Checks

```bash
npm run lint
```

```bash
npm run typecheck
```

```bash
npm test
```

```bash
npm run build
```

### End-to-end (Playwright)

These run against the real backend in Development, freshly seeded, and this app on port 3001 (`npm run build && npm start`).

The refresh test also needs the backend's access tokens shortened to one minute. Every request reaches the backend from one IP (127.0.0.1), so the suite goes over both rate limits (5 sign-ins and 100 requests a minute). Start the backend with `Jwt__AccessTokenMinutes=1 RateLimiting__AuthPermitLimit=200 RateLimiting__GeneralPermitLimit=2000`, plus `Pdf__ChromiumPath` if documents should get their PDF, then:

```bash
SHORT_TOKENS=1 npm run test:e2e
```

Without `SHORT_TOKENS`, that one test is skipped. The enrolment and bulk-issue tests reset `it@`'s and `certificates@`'s 2FA through the CEO first, so the suite can be rerun against the same database (wait four minutes between runs: the backend remembers each used 2FA code that long).

## Docker

```bash
docker build -t aiaetar-admin .
```

```bash
docker run -p 3001:3001 -e BACKEND_URL=https://api.aiaetar.com aiaetar-admin
```

The image is Next's standalone server on Node 22, running as `node`. Serve it at `Urls__Admin` (`https://admin.aiaetar.com`), because the backend's emails link there.
