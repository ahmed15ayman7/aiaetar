# Project skills

Skills for every folder in this repository, loaded by Claude Code from here. Each one keeps its upstream text and license; `lean-code` and `simplify-codebase` also carry an "AIAETAR binding" section that ties them to this repository's rules. The folder's `CLAUDE.md` always wins over a skill.

| Skill | Use it for | Source |
|---|---|---|
| [`lean-code`](lean-code/SKILL.md) | Writing the smallest sufficient code for a task: the "does it need to exist? stdlib? platform? existing dependency? one line?" ladder before writing anything. Intensity: lite / full / ultra. | `AnastasiyaW/codex-claude-code-config` @ `6c062e0`, MIT |
| [`simplify-codebase`](simplify-codebase/SKILL.md) | Auditing (Survey) or, when asked, removing accidental complexity (dead code, duplicate state, relay layers), each cut proven against its real consumers and verified. | `tt-a1i/simplify-codebase` @ `5da55ef`, MIT |
| [`ponytail`](ponytail/SKILL.md) | The smallest complete change, and a reply that ends with what was skipped and the risks. Levels lite / full / ultra. | `DietrichGebert/ponytail`, MIT |
| [`ponytail-review`](ponytail-review/SKILL.md), [`ponytail-audit`](ponytail-audit/SKILL.md) | Review a change, or audit the whole repo, for bugs, security, load, missing tests and what to delete. | `DietrichGebert/ponytail`, MIT |
| [`ponytail-debt`](ponytail-debt/SKILL.md), [`ponytail-gain`](ponytail-gain/SKILL.md), [`ponytail-help`](ponytail-help/SKILL.md) | List the `shortcut:` comments, show the savings, or the quick reference. | `DietrichGebert/ponytail`, MIT |
| [`security-audit`](security-audit/SKILL.md) | Source-first security review: trust boundaries, safe reproduction, severity and the smallest fix. | `cloudflare/security-audit-skill`, MIT |
| [`frontend-design`](frontend-design/SKILL.md) | Visual direction for new screens (inside `admin/` and `web/`, the prototype and design system still win). | Anthropic `frontend-design` plugin, Apache-2.0 |
| [`codebase-design`](codebase-design/SKILL.md) | Vocabulary for deep modules: where a seam goes and how to make code testable. | Anthropic skills |
| [`docx`](docx/SKILL.md), [`pdf`](pdf/SKILL.md), [`xlsx`](xlsx/SKILL.md) | Reading and producing Word, PDF and Excel files (scope documents, forms, import templates). | Anthropic skills, Apache-2.0 |
| [`markitdown`](markitdown/SKILL.md) | Reading Office files and web pages as Markdown before working on them. | Anthropic skills |

Invoke them by name (`/lean-code`, `/ponytail`, `/security-audit`, …) or let Claude pick them from their descriptions.
