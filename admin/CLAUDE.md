# CLAUDE.md — admin

The AIAETAR admin dashboard: Next.js 16 (App Router) + TypeScript, as a BFF in front of `../backend`.

- **Rules:** `.claude/rules/admin-conventions.md` (the BFF boundary, permissions, text and direction, design, code). Never copy the backend's .NET rules into this folder.
- **Design source of truth:**
  - `../docs/design/design-system/` (tokens, components);
  - the working prototype `../docs/design/prototype/` (every screen, role and state agreed in the scope).

  Build screens to match the prototype; don't redesign them.
- **Bilingual from day one:** Arabic (RTL, default) and English, chosen per user (the `aiaetar_locale` cookie, set from the user's `preferredLanguage` at sign-in).
- **Roles and what each one sees:** `../docs/scope/AIAETAR-System-Scope.md`, section "الهوية والصلاحيات والأمان". The UI hides what a role can't do, but the backend is what enforces it.
- **How it's built and run:** `README.md`.
