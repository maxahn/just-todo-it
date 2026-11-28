# Recurring Task Completion Stats

## Problem Statement

When a recurring task comes up (e.g. "Clean bedroom" every Monday), the user has no visibility into how long it has historically taken them to complete it. They set a time estimate from gut feel with no feedback loop. They don't know whether their estimate is realistic, whether they're getting faster or slower, or how often they actually finish within their estimate.

## Solution

Show a compact stats summary on the MissionTask card — the screen the user sees right before pressing "Start Task" — for recurring tasks that have at least one past completion. The summary shows the average completion time over the last 5 occurrences and what fraction of those occurrences beat the current time estimate. The stats update live as the user adjusts their estimate via the +/- buttons.

## User Stories

1. As a user viewing a recurring task, I want to see my average completion time for the last 5 times I did this task, so that I can set a more realistic time estimate.
2. As a user viewing a recurring task, I want to see how often I met or beat my estimated time, so that I know whether my estimate is achievable.
3. As a user adjusting my time estimate, I want the beat rate to update immediately, so that I can see at a glance whether the new estimate is realistic.
4. As a user viewing a recurring task with no past completions, I want the stats section to be absent (not empty or placeholder), so that the card stays clean.
5. As a user viewing a non-recurring task, I want to not see completion stats, so that irrelevant information doesn't clutter the screen.
6. As a user who has completed a recurring task fewer than 5 times, I want to see stats based on however many completions exist, so that I still get useful feedback.
7. As a user, I want the average colored green when it's under my estimate and amber when it's over, so that I get an instant visual read on my performance.
8. As a user completing a task, I want the session's actual duration and my estimate at that time to be recorded, so that future stats are accurate.
9. As a returning user with existing session history, I want my past sessions to be included in the stats even though they were recorded before this feature existed, so that I don't lose historical context.
10. As a user, I want completion stats to exclude cancelled sessions, so that incomplete work doesn't skew my averages.
11. As a user who beats my estimate, I want that counted as "under estimate" (actual time <= estimate, inclusive), so that finishing exactly on time still counts as a win.

## Implementation Decisions

### Data model changes

The Session record gains two new fields:

- `completedAt` (string, ISO timestamp) — set when the task is completed via `completeTask()`. Used to identify completed sessions and to order them by recency. Sessions without `completedAt` are excluded from stats.
- `estimatedDuration` (number, minutes) — snapshotted from the task's `tasks_extra` record at completion time. Stored for future use (e.g. estimate trend analysis) but not displayed in this iteration.

The TinyBase schema for the sessions table is updated to include both fields.

### Backfill

A one-time backfill runs for existing sessions that have sub-sessions but no `completedAt`:

- `completedAt` is inferred from the `end` timestamp of the last sub-session in that session.
- `estimatedDuration` is copied from the current `tasks_extra` value for that task (an approximation, since the actual estimate at completion time is unknown).

Sessions with no sub-sessions (previously cancelled) are not backfilled — they remain excluded from stats.

### Stats computation

A pure utility function computes the stats from an array of completion times (in seconds) and a current estimate (in minutes). It returns:

- `avgMinutes` — mean of up to the last 5 completion times, rounded to the nearest minute.
- `beatCount` — number of those completions where completion time <= current estimate.
- `totalCount` — number of completions considered (1–5).
- Returns `null` when the input array is empty.

"Completion time" is the sum of sub-session durations within a completed session — focused work time only, excluding pauses.

"Last 5" means the 5 most recent by `completedAt` timestamp.

### Completion recording

When `completeTask()` is called, the active session is updated with:

- `completedAt` set to the current ISO timestamp.
- `estimatedDuration` copied from the task's current `tasks_extra.estimatedDuration`.

This happens before `finishSession()` clears the active session ID.

### Display

The stats render between the time estimation controls and the Start/Defer buttons in the MissionTask component. Format:

- Average: `Avg: 18m` (compact, rounded to nearest minute)
- Beat rate: `3/5 under estimate` (fraction, not percentage)
- Color: green when average is under or equal to estimate, amber when over. Same logic for the beat rate text.

The section only renders when: `dueIsRecurring` is true AND at least 1 completed session with `completedAt` exists for the task.

### Reactivity

The beat rate recalculates as the user adjusts the estimate via the +/- 5-minute buttons, since it compares against the current `estimatedDuration` from `tasks_extra`.

## Testing Decisions

### Seam

The primary testing seam is the pure stats computation utility function. It takes plain arrays and numbers as input and returns a stats object or null. No TinyBase store, no React rendering, no context providers needed.

### What makes a good test here

Tests should exercise the external behavior of the computation — given these completion times and this estimate, what stats come out? They should not test how the data is queried from TinyBase or how the component renders.

### Test cases to cover

- Empty input returns null
- Single completion returns that value as the average, with correct beat/miss
- Exactly 5 completions returns the correct average and beat count
- More than 5 completions only considers the last 5 (most recent)
- Beat boundary: completion time exactly equal to estimate counts as "beat"
- Beat boundary: completion time 1 second over estimate counts as "miss"
- Rounding: average rounds to nearest minute (e.g. 90 seconds of total average → 2m, not 1m)

### Prior art

`features/tasks/utils/__tests__/sumSessionsDurationMs.test.ts` — same pattern of testing a pure utility with constructed inputs. `features/tasks/utils/__tests__/formatTime.test.ts` — same.

## Out of Scope

- Displaying the historical estimate (stored but not shown in this iteration)
- Showing individual past completion times (a drill-down or history view)
- Stats for non-recurring tasks
- Trend visualization (chart of completion times over time)
- Changing the cancel behavior to preserve completed sub-sessions (tracked separately in `.scratch/session-cancellation/`)
- Syncing stats or session data back to Todoist

## Further Notes

- The existing `taskCompleted` boolean on SubSession is never set to `true` in current code. This feature does not rely on it — it uses the new `completedAt` on Session instead. Cleaning up the unused `taskCompleted` field is out of scope.
- Todoist preserves the same task ID across occurrences of a recurring task (completing one bumps the due date but keeps the ID). This is what makes the feature possible — sessions are already linked to recurring tasks correctly via `taskId`.
- The session cancellation behavior change (preserving completed sub-sessions) is a related but separate concern tracked at `.scratch/session-cancellation/issues/01-preserve-completed-subsessions-on-cancel.md`.
