Status: resolved

Blocked by: 01, 02

# Docs: GLOSSARY / ADR 0005 verification + reference-doc data model

Spec: `../spec.md` (Further Notes — GLOSSARY adds "Subtask" and "Breakdown"; ADR 0005 rationale; Sub-Session vs Subtask naming discipline).

## What

Finalize the docs for the feature. ADR `docs/adr/0005-local-only-subtasks-for-task-breakdown.md` and the GLOSSARY `Subtask`/`Breakdown` entries already exist — verify they match what shipped and fill the remaining reference-doc gap (the data model in the project reference does not yet mention the new table/column).

## Where

- `GLOSSARY.md` — confirm `## Subtask` and `## Breakdown` entries are accurate against the implemented hooks/schema; tighten wording if the implementation diverged. Ensure the Sub-Session vs Subtask distinction is explicit (close names — full words only, never abbreviated).
- `docs/adr/0005-local-only-subtasks-for-task-breakdown.md` — confirm it reflects the shipped design (local-only `subtasks` table, `sessions.subtaskId`, excluded from sync reconciliation, no carry-over to recurring occurrences). Adjust only if the implementation diverged.
- `docs/CLAUDE.md` (project reference) — add the `subtasks` table and the `sessions.subtaskId` column to the "Data Model (TinyBase Tables)" section, and note the sync-exclusion invariant (subtasks are not reconciled by absence; cascade only on explicit `tasks` row delete).

## Acceptance criteria

- GLOSSARY and ADR 0005 accurately describe the shipped feature.
- `docs/CLAUDE.md` data model documents `subtasks` and `sessions.subtaskId` and the sync-exclusion invariant.
- No code changes in this ticket.

## Notes

Docs-only. Should land near the end so it reflects final seams; blocked on schema (`01`) and the primary hook (`02`).

## Comments

Resolved — implemented on integration branch `feature/task-breakdown` (tip 83e12f2) and merged. Full suite green except two pre-existing unrelated baseline failures (`formatTime` cross-day, `useActiveSessionsQuery` shared-ID). Two-axis code review (Standards + Spec) run and all findings fixed.
