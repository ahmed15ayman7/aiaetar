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
- **Use the prototype's own classes.**
  - `src/app/prototype.css` is the prototype's CSS copied as-is (tokens, `ai-*` design system classes, layout classes such as `shell`, `hdr`, `ph`, `tabs`, `hero-card`). Never edit it by hand: change the prototype, then run `python3 admin/scripts/sync-prototype-css.py` from the repo root.
  - Build a screen from the same classes the prototype's markup uses (`docs/design/prototype/app.js`, `ds/bundle.js`), through the primitives in `src/components/ui.tsx` where one exists.
  - The few additions the dashboard needs (link versions of the prototype's buttons) live at the end of `src/app/globals.css`.
  - Tailwind utilities map to the same tokens and are for small layout touches only. No raw hex colours in components.

## Code

- **Server components by default.** Add `"use client"` only where there is state or an event handler.
- **No new dependency without a call site.** The stack is Next, next-intl, Tailwind, lucide-react, qrcode and @microsoft/signalr (live bulk-issue progress, over SSE or long polling through the BFF).
- **Tests:**
  - Unit tests (Vitest) go in `test/` for pure logic.
  - End-to-end flows (Playwright) go in `e2e/`, against the real backend.
  - A bug fix comes with the test that reproduces it.
- **Before a commit,** run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`.
