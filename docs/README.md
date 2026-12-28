# AIAETAR docs

Everything the system is built from: the agreed scope, the institute's own documents, the design system, and the prototype.

| Path | What it is |
|---|---|
| [`scope/AIAETAR-System-Scope.md`](scope/AIAETAR-System-Scope.md) | The full system scope and every decision from the question rounds (Arabic). Snapshot of the live doc at https://claude.ai/artifact/1uAurSydGg1KjyCnvwBYQv. Its 4 diagrams are only in the live doc. |
| [`testing.md`](testing.md) | The gate: the one command that runs typecheck, lint, the unit and integration tests and the end-to-end suite, what the end-to-end suite covers, the seeded states, and how far the proof of each of the nine regressions went. |
| [`backend/scaffold-plan.md`](backend/scaffold-plan.md) | The backend foundation plan, file by file, written against `backend/CLAUDE.md` (approved and built). |
| `backend/identity.md`, `people.md`, `programs.md`, `certificates.md`, `files-and-pdf.md`, `verification.md`, `notifications.md`, `audit.md` | One page per backend feature: rules, endpoints, development data, what's left. |
| [`references/source/`](references/source/) | The institute's original files: the 20 certificate templates, the badges policy guide, the master institutional manual, the IMS coding guide, and the institute profile. |
| [`references/markdown/`](references/markdown/) | The same documents converted to Markdown, for search and for AI agents. |
| [`templates/AIAETAR-Guide-Template.docx`](templates/AIAETAR-Guide-Template.docx) | The Word template for every guide or book the institute issues. Its «خلاصة البند» tables are what the assistant reads; `scripts/check-guide.py` checks a finished guide and extracts them. |
| [`templates/AIAETAR-Guide-Example.docx`](templates/AIAETAR-Guide-Example.docx) | The same template filled in with sample content under the Marriott and A Capital Holding names, to show how a finished guide looks. Not an issued document. |
| [`design/design-system/`](design/design-system/) | The AIAETAR design system: `tokens.json`, `components/bundle.js` + `bundle.css`, component READMEs and previews. Live version: https://claude.ai/artifact/FkJNJ81NdpduWKzAzoESbJ |
| [`design/facility-portal/`](design/facility-portal/) | The interactive prototype of the facility's own dashboard, with sample data: what the general manager, the quality manager and an employee each see. Live version: https://claude.ai/artifact/JwxH4GFBCwx2cUgttS2DWK |
| [`design/prototype/`](design/prototype/) | The interactive prototype of the whole system (public site, verification, magazine, dashboard for every role). Open `index.html`. Live version: https://claude.ai/artifact/JJH5FuBSSAmWGi9VrHr4X6 |

Not in the repo:

- The walkthrough video (124 MB). It's over GitHub's 100 MB file limit.
- The budget PDF, because it's financial.

## Updating

- When the live scope doc changes, re-export it to `scope/AIAETAR-System-Scope.md` in the same change.
- Prototype image credits: `design/prototype/img/mag/credits.json` and `design/prototype/img/programs/credits.json`. The magazine photos are CC0 placeholders until the institute supplies real ones.
