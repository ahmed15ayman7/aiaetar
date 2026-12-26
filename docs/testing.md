# The gate

One command decides whether a change may be merged:

```bash
scripts/gate.sh
```

It runs four steps, and it runs all four even when an earlier one failed, so one run tells you everything that is
broken. The exit code is non-zero if any step failed. Logs land in `/tmp/aiaetar-gate` (override with `GATE_LOGS`).

| Step | What it runs | Why it is in the gate |
|---|---|---|
| `backend` | `dotnet test` on `Aiaetar.WebAPI.Tests` (SQLite in memory, no database needed) | the API's rules, permissions, validators and integration behaviour |
| `admin` | `npm run typecheck`, `npm run lint`, `npm run test` | the dashboard compiles, lints and its units pass |
| `web` | the same three in `web/` | the public site compiles, lints and its units pass |
| `e2e` | `scripts/e2e-stack.sh start` (production builds, a throwaway Postgres, `MockDataSeeder`), then `npx playwright test`, then the stack stops | the real screens, in a real browser, against a real API |

Run one step alone while you work: `scripts/gate.sh admin`. `GATE_KEEP_STACK=1 scripts/gate.sh e2e` leaves the stack
up for debugging.

Nothing in the gate may reach production. The stack script and `e2e/playwright.config.ts` both refuse any base URL
that is not `127.0.0.1` or `localhost`, and every URL the stack sets is a loopback one.

## What compile, lint and unit tests cannot see

A required field that lives on a later step of a form is invisible to all three. The dashboard's issue wizard, for
example, kept the second step's required field out of the first step's validation, so an officer could reach a dead
end where the button did nothing and no message explained it: TypeScript is happy, ESLint is happy, and every unit
test is happy, because none of them render the two steps in sequence. Only a browser that clicks the first step's
button and then reads the screen finds it. That class of bug is why the end-to-end suite is in the gate rather than
beside it.

## The end-to-end suite

It does not run in the build sandbox. That box kills detached processes as soon as the command that started them
returns, so the stack cannot outlive the call that starts it, and a call is capped at about two minutes: the two
production builds alone are longer. In dev mode the stack does come up, but the existing admin specs stall there too,
so it is the box and not the suite. Run the `e2e` step on the gate machine.

`e2e/` holds the suite: `tests/admin` runs against the dashboard, `tests/web` against the public site. One worker,
because the backend accepts each authenticator code once and the seeded data is shared.

- `tests/admin/admin.spec.ts` - the dashboard's own flows (sign-in, registers, certificates, bulk issue, duplicate
  issuance).
- `tests/admin/screens.spec.ts` - every screen, once in Arabic and once in English, plus the seeded states behind
  them, an account still waiting on its invitation, and an account that holds no role at all.
- `tests/admin/regressions.spec.ts` - the nine regressions a client hit, one test each.
- `tests/admin/notifications.spec.ts`, `tests/admin/contact-messages.spec.ts`, `tests/admin/registrations.spec.ts` - the bell, the contact inbox and the diploma registrations with their Excel file.
- `tests/web/regressions.spec.ts` - the public site's regressions: the newsletter form, the malformed verification
  code, the per-visitor rate limit, the programmes page.
- `tests/web/reduced-motion.spec.ts` - with `prefers-reduced-motion: reduce` every page shows its content and nothing
  slides; without it the headings still do.

### The nine regressions, and what was actually proven

A regression test is only worth what it can catch. For each of the nine, this is what was established: whether the
test was seen to fail on the code before its fix, or only written from the fix's own diff. The suite is not nine
proven pre-fix failures: four of them are proven by inspection of the pre-fix tree, the rest are not.

| # | Regression | Test | Proven to fail before its fix? |
|---|---|---|---|
| 1 | Newsletter form reports success without sending anything | `tests/web/regressions.spec.ts` | **Yes, by inspection.** `api/newsletter` did not exist at `f28d469^` (the route count is 0 there) and the footer rendered its success line with no request. |
| 2 | The sidebar offers `/quality` and no page exists behind it | `tests/admin/regressions.spec.ts` | **Yes, by inspection.** At `8e5c635^` there is no `app/(app)/quality` directory while `navigation.ts` already lists `{id:"quality", href:"/quality"}`. |
| 3 | Retry email / resend invitation stays on "Loading" forever | `tests/admin/regressions.spec.ts` | Not proven against a pre-fix tree. Written from the fix's diff. |
| 4 | `/verify/%FF` answers 500 instead of 404 | `tests/web/regressions.spec.ts` | Not proven. The pre-fix `verify.ts` already encoded the segment, so the 500 came from somewhere else and the malformed case is not yet tied to a specific pre-fix tree. |
| 5 | The public rate limit is keyed on the proxy's address, not the visitor's | `tests/web/regressions.spec.ts` | **Yes, by inspection.** Pre-fix `backend.ts` sent no caller headers at all (only `Accept` and `content-type`), so every visitor shared one bucket. |
| 6 | The dashboard's email rule refuses addresses the API accepts | `tests/admin/regressions.spec.ts` | **Yes, by inspection.** Pre-fix `admin/src/lib/person-rules.ts` carried its own stricter expression (a local part, an `@`, and a dotted domain) and the person form used it. Where it belongs: the invite form had no email rule at all, so this regression is the person screen's, not the invitation screen's. |
| 7 | The PDF download never starts on iPhone Safari | `tests/admin/regressions.spec.ts` | **Yes, by inspection.** `api/verify-pdf` did not exist at `46fa8e3^`. |
| 8 | The public programmes page shows the site's 81 hardcoded programmes | `tests/web/regressions.spec.ts` | Not proven, and the test is `fixme`: the page still renders the site's own list, so the test is written and skipped with that reason rather than made to pass. |
| 9 | The sidebar lists sections for permissions the page then refuses | `tests/admin/regressions.spec.ts` | Not proven. Pre-fix `navigation.ts` was already gated by permission, so the pre-fix defect is in the pages' own gates, not the sidebar's list; that is what the test asserts. |

A full pre-fix run of all nine would need a separate `npm install` and production build per era (the fix commits
changed the apps' dependencies, so an old tree does not build against today's `node_modules`). That work was priced at
roughly an hour of wall clock and deliberately not spent: coverage of the screens was worth more than proof of
provenance for tests already written. This table is the record of exactly how far the proof went.

### The seeded states

`MockDataSeeder` is the only seeder, and it runs on every stack start. Beyond the accounts, people, programmes and
certificates it has always held, it now seeds the states the screens separate:

- documents in every state: draft, waiting for approval, issued (with its number and verify code), withdrawn with its
  reason, and the serial counter after them
- one published magazine issue with a published article, one draft issue with a draft article, under the eight
  categories
- expenses paid, overdue (unpaid and past its due date) and scheduled, with the serial counter after them
- an account whose invitation nobody has accepted (no password: the users screen offers "resend the invitation")
- an account with no role and nothing of its own (an empty sidebar, and every register refuses it)
- a person holding a passport instead of a national ID
- certificates in every lifecycle state, a document awaiting approval, an unread notification, and email templates
  with their wording, all of which it already held

Every screen test reads these rows, so an empty register fails the gate rather than passing quietly.

## Rules the suite holds itself to

- **Never loosen an assertion to make it pass.** If the app is wrong, the test stays red and the report carries the
  failing request and response.
- **Nothing against production.** Local stack only, enforced in two places.
- **A production build, not a dev server.** `E2E_MODE=prod` builds both apps and serves them with `next start`: a dev
  server compiles routes on first hit and can be killed for memory, which is not a gate.
- **The stack must never serve an old build.** `scripts/e2e-stack.sh stop` frees the listening port, not only the pid
  file, because `next` forks its own server and the port is what decides which build answers.
- **The stack trusts its own loopback.** The site and the API run on one machine here, so the API is told that
  `127.0.0.1/32` is a known proxy; without it every visitor's calls look like one address and the per-visitor rate
  limit cannot be reproduced locally.
