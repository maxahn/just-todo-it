Status: resolved

Blocked by: 01, 02, 03, 04, 05, 06

# Docs: ADR 0004, GLOSSARY, reference docs

## What

Record the decision and update reference docs so the codebase's documented model matches the new two-way duration sync.

## Where

- `docs/adr/0004-two-way-duration-sync.md` (new) — Context / Decision / Why / Consequence. Record: estimate mirrors Todoist duration both ways; no default; immediate fire-and-forget POST (no offline queue — ADR 0002's general engine stays deferred, this fires its trigger for duration only); pull overwrites local; the accepted offline/no-retry limitation; Todoist requires a due date/time to accept a duration.
- `GLOSSARY.md` — update **Estimated Duration** (now optional, mirrors Todoist duration, two-way; timer counts up when absent); add a **Duration** term (Todoist's native field, converted to minutes); update **Beat Rate** (undefined when no estimate); update **Remote Source** to list `updateTaskDuration`.
- `docs/CLAUDE.md` — update the `tasks_extra` table description (no default; `estimatedDuration` two-way synced), the "Local → Remote" and Remote Source interface lines (add `updateTaskDuration`), and the "Known WIP" two-way-sync note (now done for duration only).

## Acceptance criteria

- ADR 0004 exists and is referenced from the GLOSSARY/CLAUDE updates.
- No reference doc still claims `estimatedDuration` defaults to 25 or is local-only / never synced.

## Notes

Keep ADR prose in the house style of ADR 0002/0003 (Context / Decision / Why / Consequence). Do not restate file paths in the GLOSSARY.

## Comments

- Resolved on integration branch `feat/duration-sync` (tip eff27d5), merged via its own worktree branch. All acceptance criteria met; adapter/hook/util seam tests green.
