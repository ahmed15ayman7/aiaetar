# CLAUDE.md

This repo holds the AIAETAR platform as four independently governed folders, not one application.

## Projects

| Project | Path | Stack | Rules |
|---|---|---|---|
| Public site (current Next.js app) | `web/` | Next.js / TypeScript | `web/` conventions (no dedicated rules file yet) |
| Admin dashboard | `admin/` | Next.js / TypeScript (not scaffolded yet) | `admin/CLAUDE.md` |
| Backend API | `backend/` | ASP.NET Core / .NET 10 | `backend/CLAUDE.md` + `backend/.claude/` |
| Docs, references, design | `docs/` | Markdown + source files | `docs/README.md` |

Each project's own `CLAUDE.md` (and its `.claude/rules/`, `.claude/templates/`) loads automatically when a file inside that folder is read. That file is the authority for everything inside its folder; this root file only orients and sets the rules that hold across all of them.

## Project skills

`.claude/skills/` holds the skills for every folder: `lean-code` and `ponytail` (the smallest sufficient change), `simplify-codebase`, `ponytail-review`/`ponytail-audit` and `security-audit` (review and audit), `frontend-design` and `codebase-design`, and `docx`/`pdf`/`xlsx`/`markitdown` for documents. Each folder's rules still win; see `.claude/skills/README.md`.

## Cross-project rules

- Never apply one project's architecture rules, naming conventions, or anti-patterns to another project's code. `backend/` rules are .NET-only.
- `web/` and `admin/` talk to the backend through its HTTP API only. No frontend reads the database directly.
- If a task spans projects (a new endpoint plus the screen that calls it), keep each project's rules inside its own folder.
- If a request doesn't make the target project obvious, ask before touching files.
- The system scope (`docs/scope/AIAETAR-System-Scope.md`) is the source of truth for *what* to build. The backend rules (`backend/CLAUDE.md`) are the source of truth for *how* the backend is built. Where they disagree on a technical shape, the rules win; see `docs/backend/scaffold-plan.md` "Scope reconciliation".
