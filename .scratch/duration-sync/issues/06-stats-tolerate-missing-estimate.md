Status: resolved

Blocked by: 04

# Recurring stats tolerate a missing estimate

## What

With no estimate there is nothing to beat. Keep the average completion time, but omit the beat rate for a recurring task that has no estimate.

## Where

- `features/tasks/utils/computeRecurringTaskStats.ts` — accept `currentEstimateMinutes?: number`. When absent, return `avgMinutes` + `totalCount` as today but `beatCount: null` (type `number | null`). No `number <= undefined` / NaN path.
- `features/tasks/hooks/useRecurringTaskStats.ts` — widen the estimate param to `number | undefined`; pass it straight through.
- `features/tasks/components/MissionTask.tsx` — render the "under estimate" fraction only when `beatCount != null`; keep the average line regardless. (This dovetails with ticket `04`'s MissionTask edits.)

## Acceptance criteria

- `computeRecurringTaskStats.test.ts`: with no estimate, returns the correct avg/total and `beatCount: null`; existing numeric-estimate cases unchanged.
- MissionTask shows the average for a no-estimate recurring task but no beat fraction; a recurring task with an estimate shows both as before.

## Notes

`beatCount` changing from `number` to `number | null` is a deliberate type widening; update the `RecurringTaskStats` interface and its consumers.

## Comments

- Resolved on integration branch `feat/duration-sync` (tip eff27d5), merged via its own worktree branch. All acceptance criteria met; adapter/hook/util seam tests green.
