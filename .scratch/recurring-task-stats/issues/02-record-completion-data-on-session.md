Status: ready-for-agent

# Record completion data when a task is completed

Blocked by: 01

## What

When `completeTask()` is called, write `completedAt` and `estimatedDuration` to the active session before finishing it.

## Where

- `features/tasks/contexts/TasksContext.tsx` — update `completeTask()` to set both fields on the active session row via `store.setPartialRow()` before calling `finishSession()`

## Details

- `completedAt` = `new Date().toISOString()`
- `estimatedDuration` = read from `tasks_extra` row for the task being completed (the `estimatedDuration` field, default 25)
- This must happen before `finishSession()` clears `activeSessionId`, since we need the session ID to write to

## Acceptance criteria

- After completing a task, the session row in TinyBase has `completedAt` set to an ISO timestamp
- After completing a task, the session row has `estimatedDuration` matching the task's `tasks_extra.estimatedDuration` at that moment
- Completing a task with no active session still works without error (guard the write behind the `activeSessionId` check)
