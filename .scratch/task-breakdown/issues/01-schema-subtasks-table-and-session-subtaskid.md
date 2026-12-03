Status: resolved

# Schema: `subtasks` table and `subtaskId` on `sessions`

Spec: `../spec.md` (Implementation Decisions → "Subtasks are local-only", "Sessions gain a `subtaskId`").

## What

Add the local-only `subtasks` table and a nullable `subtaskId` column on `sessions`. Foundation ticket — no behavior yet, just schema + types + the sync-exclusion invariant.

## Where

- `store/index.ts`:
  - Add `export const SUBTASK_TABLE_ID = "subtasks";`.
  - Register a `[SUBTASK_TABLE_ID]` table schema: `id: string`, `parentTaskId: string`, `title: string`, `order: number`, `estimatedDuration: number` (optional — no default, same convention as `tasks_extra.estimatedDuration`), `isCompleted: boolean` (default `false`).
  - Add `subtaskId: { type: "string" }` to the existing `[SESSION_TABLE_ID]` schema (nullable — absent/empty means a pre-breakdown session).
- `features/tasks/types.ts`:
  - Add a `Subtask` type mirroring the row shape. Add `subtaskId?: string` to `Session`.
- `features/tasks/hooks/useSync.ts`:
  - The full-sync prune / `cascadeDeleteTask` path (`cascadeDeleteTask`, the `isFullSync` reconcile loop) must NOT touch `subtasks`. Subtasks have no Todoist counterpart; delete-by-absence over `tasks` must not cascade into subtask rows. (See spec Further Notes — "excluded from sync reconciliation".) Subtask rows cascade only when a `tasks` row is explicitly deleted — defer that cascade wiring to the implementation but add a focused test asserting a full-sync prune of a parent leaves its subtask rows untouched here, OR document that no code path deletes subtasks yet (whichever is true after this ticket — do not add dead code).

## Acceptance criteria

- `subtasks` table and `sessions.subtaskId` exist in the store schema; `Subtask` type and `Session.subtaskId` exist in types.
- `npm run test:ci` green; existing `useSync` invariants (offline-safety, no `setTable`, cascade for `tasks`/`tasks_extra`) still pass.
- A test asserts a successful full sync that prunes a parent task by absence does NOT delete `subtasks` rows.

## Notes

Use the full word `subtask` everywhere — never abbreviate, and keep it distinct from `subSession` (spec Further Notes).

## Comments

Resolved — implemented on integration branch `feature/task-breakdown` (tip 83e12f2) and merged. Full suite green except two pre-existing unrelated baseline failures (`formatTime` cross-day, `useActiveSessionsQuery` shared-ID). Two-axis code review (Standards + Spec) run and all findings fixed.
