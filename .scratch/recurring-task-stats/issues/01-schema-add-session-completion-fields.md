Status: ready-for-agent

# Add `completedAt` and `estimatedDuration` fields to Session

## What

Add two new fields to the Session data model:

- `completedAt` (string) — ISO timestamp, records when a task was completed
- `estimatedDuration` (number) — minutes, snapshots the estimate at completion time

## Where

- `features/tasks/types.ts` — add both fields to the `Session` type (optional)
- `store/index.ts` — add both fields to the sessions table schema

## Acceptance criteria

- `Session` type includes `completedAt?: string` and `estimatedDuration?: number`
- TinyBase schema for the sessions table includes `completedAt: { type: "string" }` and `estimatedDuration: { type: "number" }`
- Existing sessions without these fields continue to work (fields are optional/nullable)
