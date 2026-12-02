Status: resolved

# Write-back: `updateTaskDuration` on the Remote Source + `setEstimatedDuration`

## What

Add an outbound path so an in-app estimate edit updates Todoist's native duration. Immediate, fire-and-forget POST — the same style as `closeTask`, no offline queue.

## Where

- `features/tasks/remote/TaskRemoteSource.ts` — add to the interface: `updateTaskDuration(id: string, minutes: number | null): Promise<void>;`.
- `features/tasks/remote/TodoistRemoteSource.ts` — implement over `authenticatedPost`:
  - number → `POST /tasks/${id}` with `body: JSON.stringify({ duration: minutes, duration_unit: "minute" })`.
  - `null` → `body: JSON.stringify({ duration: null })`.
- `features/tasks/hooks/useActiveTask.ts` — add `setEstimatedDuration(id, minutes: number | null)`: write locally first (`setPartialRow` for a number, `delCell` for `null`), then fire `remoteSource.updateTaskDuration(id, minutes)` without awaiting, catching+logging rejection. Export it alongside `updateTaskExtra` (which stays for `anxietyLevel`/`difficulty` and does not hit the network).

## Acceptance criteria

- `TodoistRemoteSource.test.ts`: `updateTaskDuration(id, 30)` posts `/tasks/{id}` with `{ duration: 30, duration_unit: "minute" }`; `updateTaskDuration(id, null)` posts `{ duration: null }`.
- The mocked `remoteSource` in `useSync.test.tsx` gains `updateTaskDuration: jest.fn()` so the module mock stays complete.
- A failed POST does not throw out of `setEstimatedDuration` or revert the local write.

## Notes

This is ADR 0002's "real local edit" trigger, scoped to duration only. We deliberately do not build the general mutation queue (recorded in ADR 0004, ticket `07`). Todoist only accepts a duration on a task with a due date/time — a rejection is logged, local value kept.

## Comments

- Resolved on integration branch `feat/duration-sync` (tip eff27d5), merged via its own worktree branch. All acceptance criteria met; adapter/hook/util seam tests green.
