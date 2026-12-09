# 02 — Write seam: `useSession.start` snapshots `dueDate` into `occurrenceDate`

Status: resolved
Blocked by: 01

## Context

Spec: `.scratch/recurring-task-session-scope/spec.md` (Implementation Decisions §3, Testing Decisions §1).

Red tests already written and failing on `main`:

- `features/tasks/hooks/__tests__/useSession.test.tsx` — `"snapshots the task's dueDate into occurrenceDate on the new session"`
- `features/tasks/hooks/__tests__/useSession.test.tsx` — `"omits occurrenceDate when the task has no dueDate"`

## Change

In `features/tasks/hooks/useSession.ts`, make `startSession` read the task's current `dueDate` and snapshot it onto the new session row as `occurrenceDate`. Keep the cell omitted (not written as `""`) when the task has no `dueDate`, matching how `subtaskId` is already handled.

Guidance:

- Read from `TASK_TABLE_ID` on the live store (`store.getCell(TASK_TABLE_ID, taskId, "dueDate")`), not via a React hook — `start` is a plain function on the hook's return value, and the task row is being read exactly at the moment the Session is created.
- The write is the only place `occurrenceDate` is ever set. Never touch it in `togglePause`, `cancel`, `complete`, or `reopen`.
- Treat an empty string from TinyBase (its defaulted-cell behaviour) the same as absent — don't persist `""`.

## Not in scope

- Any read-side filter (that is ticket 03).
- Any backfill of existing rows (spec Out of Scope §4).
- Any change to the `subtaskId` handling that's adjacent in the same function.

## Acceptance

- Red tests listed above now pass.
- All other existing tests in `features/tasks/hooks/__tests__/useSession.test.tsx` continue to pass (no regressions on `togglePause`, `cancel`, `complete`, `reopen`).
- `pnpm typecheck` passes.

## Comments

- Resolved on integration branch `feat/session-occurrence-scope` (commit 2a2996e). Both red tests pass; the `togglePause` / `cancel` / `complete` / `reopen` paths remain untouched.
