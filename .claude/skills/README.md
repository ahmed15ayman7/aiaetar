# Project skills

Skills for every folder in this repository, loaded by Claude Code from here. Each one keeps its upstream text and license, plus an "AIAETAR binding" section that ties it to this repository's rules. The folder's `CLAUDE.md` always wins over a skill.

| Skill | Use it for | Source |
|---|---|---|
| [`lean-code`](lean-code/SKILL.md) | Writing the smallest sufficient code for a task: the "does it need to exist? stdlib? platform? existing dependency? one line?" ladder before writing anything. Intensity: lite / full / ultra. | `AnastasiyaW/codex-claude-code-config` @ `6c062e0`, MIT |
| [`simplify-codebase`](simplify-codebase/SKILL.md) | Auditing (Survey) or, when asked, removing accidental complexity (dead code, duplicate state, relay layers), each cut proven against its real consumers and verified. | `tt-a1i/simplify-codebase` @ `5da55ef`, MIT |

Invoke them by name (`/lean-code`, `/simplify-codebase`) or let Claude pick them from their descriptions.
