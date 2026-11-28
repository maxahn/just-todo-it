Status: ready-for-agent

# Create `computeRecurringTaskStats` pure utility function

## What

A pure function that computes recurring task stats from completion time data. No dependencies on TinyBase, React, or any other module beyond basic math.

## Where

- `features/tasks/utils/computeRecurringTaskStats.ts` — the function
- `features/tasks/utils/__tests__/computeRecurringTaskStats.test.ts` — tests

## Interface

Input:
- `completionTimesSeconds: number[]` — array of completion times in seconds, ordered most-recent-first (already limited to last N by the caller)
- `currentEstimateMinutes: number` — the current estimated duration from `tasks_extra`

Output (or `null` if the input array is empty):
- `avgMinutes: number` — mean of the completion times, rounded to nearest minute
- `beatCount: number` — count where completion time <= estimate (estimate converted to seconds for comparison)
- `totalCount: number` — length of the input array

## Test cases

- Empty array → `null`
- Single completion under estimate → `{ avgMinutes, beatCount: 1, totalCount: 1 }`
- Single completion over estimate → `{ avgMinutes, beatCount: 0, totalCount: 1 }`
- Completion exactly equal to estimate → counts as beat (<=)
- Completion 1 second over estimate → counts as miss
- Multiple completions → correct average and beat count
- Rounding: average of 90s and 150s = 120s = 2m (not 1m or 3m)
- 5 completions with mixed beat/miss → correct fraction

## Acceptance criteria

- Function is exported and testable with plain inputs
- All test cases pass
