Status: ready-for-agent

# Display recurring task stats in MissionTask component

Blocked by: 01, 03

## What

Show the completion stats summary in the MissionTask card for recurring tasks with past completions.

## Where

- `features/tasks/components/MissionTask.tsx` — add the stats section
- May need a new hook or query helper to fetch completed sessions for a task from TinyBase

## Data flow

1. Check if the task has `dueIsRecurring === true` — if not, don't render stats
2. Query sessions table for all sessions with `taskId` matching the current task AND `completedAt` set
3. Order by `completedAt` descending, take the first 5
4. For each session, sum its sub-session durations to get the completion time in seconds
5. Pass the completion times array and the current `estimatedDuration` to `computeRecurringTaskStats`
6. If result is `null`, don't render the stats section
7. Otherwise render the stats

## Display

- Position: between the Time Estimation row and the Start/Defer button row
- Average: `Avg: {n}m` — green text when `avgMinutes <= estimatedDuration`, amber when over
- Beat rate: `{beatCount}/{totalCount} under estimate` — same color logic
- Keep it compact — a single row or small card, not a separate section with headers

## Reactivity

- The stats must recompute when the user adjusts the estimate via +/- buttons, since the beat rate depends on the current estimate
- The query data can be static for the lifetime of the component (past completions don't change while viewing the card)

## Acceptance criteria

- Recurring task with 1+ past completions shows average and beat rate
- Recurring task with 0 past completions shows nothing
- Non-recurring task shows nothing
- Adjusting the estimate updates the beat rate immediately
- Color is green when average <= estimate, amber when over
- Stats appear in the correct position in the card layout
