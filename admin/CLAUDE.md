# CLAUDE.md — admin

The AIAETAR admin dashboard. Not scaffolded yet.

- Stack: Next.js + TypeScript (scope decision). It talks to `../backend` over HTTP only, with the JWT issued by the backend.
- Design source of truth: `../docs/design/design-system/` (tokens, components) and the working prototype `../docs/design/prototype/` (every screen, role, and state agreed in the scope). Build screens to match the prototype; don't redesign them.
- Bilingual from day one: Arabic (RTL, default) and English, with the language chosen per user.
- Roles and what each one sees: `../docs/scope/AIAETAR-System-Scope.md`, section "الهوية والصلاحيات والأمان". The UI hides what a role can't do, but the backend is what enforces it.
- No rules file of its own yet. Add `.claude/rules/` here when the app is scaffolded; never copy the backend's .NET rules into this folder.
