Status: ready-for-agent

# Backfill existing sessions with completion data

Blocked by: 01

## What

A one-time backfill that populates `completedAt` and `estimatedDuration` on existing sessions that represent completed work but predate the new fields.

## Where

- New utility function (e.g. `store/util/backfillSessionCompletionData.ts`)
- Called once during app startup, after the store is loaded and persisted — the function should be idempotent (skip sessions that already have `completedAt`)

## Logic

For each session in the sessions table:
1. Skip if `completedAt` is already set
2. Skip if it is the currently active session (`activeSessionId`)
3. Find all sub-sessions with matching `sessionId`
4. Skip if no sub-sessions exist (cancelled session, no data to infer from)
5. Set `completedAt` to the `end` timestamp of the sub-session with the latest `end` value
6. Set `estimatedDuration` to the current `tasks_extra.estimatedDuration` for that session's `taskId` (default 25 if no `tasks_extra` row exists)

## Acceptance criteria

- Existing sessions with sub-sessions get `completedAt` and `estimatedDuration` populated
- Sessions that already have `completedAt` are not modified (idempotent)
- Sessions with no sub-sessions are skipped
- The active session is not backfilled
- Running the backfill twice produces the same result
