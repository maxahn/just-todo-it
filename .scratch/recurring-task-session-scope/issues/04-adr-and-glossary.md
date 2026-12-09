# 04 — Docs: ADR 0006 + GLOSSARY updates

Status: resolved
Blocked by:

## Context

Spec: `.scratch/recurring-task-session-scope/spec.md` (Implementation Decisions §9).

The decision to identify an Occurrence by snapshotting `tasks.dueDate` onto `sessions.occurrenceDate` at session creation (rather than generating a new `occurrenceId`, mutating the task row, or adding a new table) is load-bearing for later work. It needs its own ADR, and the GLOSSARY entries for Session and Occurrence need one-line pointers to the new cell.

## Change

1. Create `docs/adr/0006-session-occurrence-scope-via-due-date-snapshot.md`. Follow the existing ADR style (see `docs/adr/0005-local-only-subtasks-for-task-breakdown.md` for structure and voice: **Context**, **Decision**, **Why not <the alternative>**, **Consequences**). Cover:
   - **Context**: recurring tasks share one `task.id` across every Occurrence; sessions keyed only by `taskId` leak prior-occurrence history into the active-task UI.
   - **Decision**: `sessions.occurrenceDate` is set once at session creation from the task's current `dueDate`; per-task read seams filter by it; `useRecurringTaskStats` deliberately does not.
   - **Why not** a new `occurrenceId` per completion / a dedicated occurrences table / mutating the task row.
   - **Consequences**: no migration (pre-existing sessions are hidden from the active-task UI on the current occurrence but still feed stats); a manual `dueDate` edit counts as moving to a new occurrence; sync is unaffected because `applyChangeSet` already overwrites the task row via `setRow`.

2. Edit `GLOSSARY.md`:
   - Append one line to the **Session** entry noting that each Session carries an `occurrenceDate` (a snapshot of `tasks.dueDate` at start time) that pins it to one Occurrence.
   - Append one line to the **Occurrence** entry noting that an Occurrence is identified in the Sessions table by the snapshotted `dueDate` on each Session, not by a new identifier on the task.

Keep both GLOSSARY edits to one sentence each; the full reasoning lives in the ADR.

## Not in scope

- Any code change — this ticket is docs-only.
- Any update to CLAUDE.md or other agent-facing docs.
- Reformatting prior ADRs or glossary entries.

## Acceptance

- `docs/adr/0006-session-occurrence-scope-via-due-date-snapshot.md` exists and follows the structure of ADR 0005.
- The **Session** and **Occurrence** entries in `GLOSSARY.md` each gain one line pointing at `sessions.occurrenceDate`.
- No other files change.

## Comments

- Resolved on integration branch `feat/session-occurrence-scope` (commit 1204ab1). ADR 0006 added; Session and Occurrence glossary entries updated.
