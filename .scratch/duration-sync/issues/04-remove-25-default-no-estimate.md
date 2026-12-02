Status: resolved

Blocked by: 02, 03

# Remove the 25m default; "no estimate" everywhere

## What

Delete the 25-minute default at every source and make `estimatedDuration` genuinely optional, so a task with no Todoist duration and no edit has no estimate. Route in-app estimate edits through `setEstimatedDuration` (ticket `03`) so they reach Todoist.

## Where

- `store/index.ts` — `estimatedDuration: { type: "number" }` (drop `default: 25`).
- `features/tasks/types.ts` — `TaskExtra.estimatedDuration?: number` (optional). `Session.estimatedDuration` is already optional.
- `features/tasks/hooks/useSession.ts` — in `complete()`, snapshot the estimate as-is; drop `?? 25` (omit the cell when there is no estimate).
- `store/util/backfillSessionCompletionData.ts` — drop `?? 25`; omit `estimatedDuration` when the task has none.
- `features/tasks/components/MissionTask.tsx` — drop `?? 25`; use `setEstimatedDuration`. Show "Not set" when undefined; the +/- nudges start from `0` and clear (write `null`) when the result is ≤ 0.
- `features/tasks/components/TaskListItem.tsx` — drop `?? 25`; use `setEstimatedDuration`. Hide the clock/duration line when undefined; show an "Add estimate" affordance when none and a "Remove estimate" action when present; the "Time worked / estimate" line omits the estimate half when undefined.
- `features/tasks/components/TaskCard.tsx` — already guards on a truthy estimate; confirm no change needed.
- Guard every `formatDurationMinutes(estimate)` call so it never receives `undefined` (renders `"NaNm"`).

## Acceptance criteria

- No `?? 25` remains anywhere (`grep`), and the schema default is gone.
- `backfillSessionCompletionData.test.ts`: both the "no tasks_extra row" test and the "deleted task" edge case expect the session to be completed but carry **no** `estimatedDuration` cell.
- `tsc` passes for `features/tasks` / `store` (ignore pre-existing `components/ui/*` noise).
- Manual: a task with no estimate shows no fake `25m`; editing/removing an estimate in-app updates Todoist (ticket `03`).

## Notes

The visible "25m" today comes from these consumer fallbacks, not the schema default (synced-but-unedited tasks have no `tasks_extra` row). Removing the schema default alone is not enough.

## Comments

- Resolved on integration branch `feat/duration-sync` (tip eff27d5), merged via its own worktree branch. All acceptance criteria met; adapter/hook/util seam tests green.
