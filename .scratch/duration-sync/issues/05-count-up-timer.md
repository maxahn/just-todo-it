Status: resolved

Blocked by: 04

# Count-up timer when there is no estimate

## What

With no estimate there is nothing to count down from. Make the focus timer count **up** from `0:00` for a no-estimate task, while keeping today's count-down behavior when an estimate exists.

## Where

- `features/tasks/components/Stopwatch.tsx` — make `estimatedSeconds?: number` optional.
  - Present → count down from `estimatedSeconds + offset` and show the "Estimated:" line (today's behavior; negative shown with a leading `-`).
  - Absent → count up from `0:00` (elapsed = `-offset`, incrementing), hide the "Estimated:" line, no negative.
- `features/tasks/components/TaskTimer.tsx` — remove the `25 * 60` fallback; pass `estimatedSeconds` as `minutes * 60` when an estimate exists, else `undefined`.

## Acceptance criteria

- A task with an estimate: timer counts down and shows "Estimated:" exactly as before.
- A task with no estimate: timer counts up from `0:00`, no "Estimated:" line, never negative.
- Already-recorded sub-session time (`offset`) is still reflected on resume in both modes.
- Verified by running the app (no component-test harness in this repo).

## Notes

`Stopwatch` already renders negatives and re-syncs on `offset` change for Android backgrounding — preserve that. The only new axis is count direction + whether the estimate line renders.

## Comments

- Resolved on integration branch `feat/duration-sync` (tip eff27d5), merged via its own worktree branch. All acceptance criteria met; adapter/hook/util seam tests green.
