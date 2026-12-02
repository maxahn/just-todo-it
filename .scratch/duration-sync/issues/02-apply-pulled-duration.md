Status: resolved

Blocked by: 01

# Apply pulled duration to `tasks_extra` in `applyChangeSet`

## What

Make an inbound sync write Todoist's duration into the local Estimated Duration. Todoist is the source of truth on pull: a numeric value sets the estimate, `null` clears it, `undefined` leaves it untouched.

## Where

- `features/tasks/hooks/useSync.ts` — in `applyChangeSet`, for each non-deleted change, after `setRow(TASK_TABLE_ID, …)` and in the **same transaction**:
  - `estimatedDurationMinutes` is a number → `store.setPartialRow(TASK_EXTRA_TABLE_ID, id, { estimatedDuration })` (preserves `anxietyLevel`/`difficulty`).
  - `estimatedDurationMinutes === null` → `store.delCell(TASK_EXTRA_TABLE_ID, id, "estimatedDuration")`.
  - `undefined` → do nothing.
  - Never `setTable`. Deleted changes still cascade-delete as today.

## Acceptance criteria

- `useSync.test.tsx` covers: numeric duration writes `estimatedDuration`; `null` clears it but keeps other `tasks_extra` cells (e.g. `anxietyLevel`); `undefined` leaves an existing estimate untouched.
- Existing invariants still pass: a thrown `pullChanges` leaves `tasks`/`tasks_extra`/`syncToken` unchanged; `applyChangeSet` never calls `setTable`; full-sync reconcile + cascade-delete unchanged.

## Notes

This is the first time sync writes `tasks_extra`; today `applyChangeSet` only writes `tasks` and cascade-deletes `tasks_extra`. Keep the write-time surface minimal — `setPartialRow`/`delCell` only.

## Comments

- Resolved on integration branch `feat/duration-sync` (tip eff27d5), merged via its own worktree branch. All acceptance criteria met; adapter/hook/util seam tests green.
