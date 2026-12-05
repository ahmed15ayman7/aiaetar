# Admin conventions

Rules for code inside `admin/`. They are TypeScript/Next.js only; the backend's .NET rules never apply here.

## The BFF boundary

- **The browser never holds a token.** Access and refresh tokens live in HttpOnly cookies (`aiaetar_at`, `aiaetar_rt`), set only by `src/app/api/session/[...action]/route.ts`. Never return a token to the page, never read one in a client component, never put one in `localStorage`.
- **Every backend call goes through the BFF.**
  - Client components call `api` (`src/lib/api.ts`), which hits `/api/backend/...`.
  - Server components call `backendGet` (`src/lib/server/backend.ts`).
  - Nothing calls the backend's URL from the browser.
- **Refresh lives in one place**, `src/proxy.ts` with `refreshOnce`. The backend revokes every session when a refresh token is used twice, so never add a second refresh path.
- **`src/lib/server/*` is server-only** (`import "server-only"`). Keep secrets and cookie logic there.
- **Unsafe requests need the same origin** (`sameOrigin`). Keep that check on any new route handler that changes state.

## Permissions

- Read them from `currentUser().permissions`, the backend's own list.
- A section declares the permissions that open it in `src/lib/navigation.ts`. A page outside them calls `notFound()`; it doesn't show a disabled screen.
- Hiding is convenience. The backend enforces every permission, so never skip a backend check because the UI hid the button.

## Text and direction

- **Every string a person sees** comes from `messages/ar.json` and `messages/en.json`, added to both in the same change. Arabic is the default.
- **Use logical CSS** (`ms-`/`me-`, `ps-`/`pe-`, `start`/`end`, `border-s`), never `left`/`right`. The layout flips with `dir`.
- **Backend messages are already localized** (the BFF forwards the locale as `Accept-Language`). Show `message` as it comes, and branch on `errorCode`, never on the text.

## Design

- **Match the prototype** in `../docs/design/prototype/`. Don't redesign a screen.
- **Use the tokens** in `src/app/globals.css` (copied from `../docs/design/design-system/`) and the primitives in `src/components/ui.tsx` before adding new ones. No raw hex colours in components.

## Code

- **Server components by default.** Add `"use client"` only where there is state or an event handler.
- **No new dependency without a call site.** The stack is Next, next-intl, Tailwind, lucide-react, qrcode and @microsoft/signalr (live bulk-issue progress, over SSE or long polling through the BFF).
- **Tests:**
  - Unit tests (Vitest) go in `test/` for pure logic.
  - End-to-end flows (Playwright) go in `e2e/`, against the real backend.
  - A bug fix comes with the test that reproduces it.
- **Before a commit,** run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`.
