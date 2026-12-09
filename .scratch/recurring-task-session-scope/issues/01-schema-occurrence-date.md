# 01 — Schema: add `occurrenceDate` cell to `sessions`

Status: resolved
Blocked by:

## Context

Spec: `.scratch/recurring-task-session-scope/spec.md` (Implementation Decisions §2).

The fix hinges on a single new cell on the `sessions` table that pins each Session to the Occurrence (GLOSSARY: Occurrence) it was started in. Every other ticket in this feature reads or writes that cell, so the schema change ships first and alone.

## Change

In `store/index.ts`, add one cell to the `SESSION_TABLE_ID` table schema:

```ts
occurrenceDate: { type: "string" }, // snapshot of tasks.dueDate at session start; absent for tasks with no dueDate
```

Place it after `subtaskId` (keep nullable-cell comments adjacent).

## Not in scope

- Any migration of pre-existing rows.
- Any default value — the cell is written only at session creation (ticket 02) and must remain absent otherwise.
- Any change to other tables.

## Acceptance

- TinyBase accepts rows written with or without `occurrenceDate` — it is a plain nullable string cell, like `subtaskId`.
- `pnpm typecheck` passes.
- Existing tests continue to pass unchanged (this ticket adds no new tests; tickets 02/03 drive the behaviour).

## Comments

- Resolved on integration branch `feat/session-occurrence-scope` (commit 606a391). Schema cell added; no behavior change in this ticket.
