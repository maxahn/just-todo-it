Status: resolved

# TasksContext stub method spec tests

Blocked by: 04

## What

Spec user story 7 (`.scratch/test-hardening/spec.md`). Use the harness from ticket 04.

## Where

- `features/tasks/contexts/__tests__/TasksContext.stubs.test.tsx` (new file)

## Acceptance criteria

- `getIsActive`, `getTotalSessionsDuration` and `removeSession` each have tests asserting the expected domain behavior (see GLOSSARY.md). These fail against the current stubs, and that is intended.

## Comments

Done. Tests in `features/tasks/contexts/__tests__/TasksContext.stubs.test.tsx` (uses `@/test-utils/tasksProviderHarness`, no harness changes). Expected semantics come from GLOSSARY.md (Session, Sub-Session, Completion Time), the pre-TinyBase implementations in commit 3027568, and how `TaskTimer` calls `removeSession` (an index into the active session's sub-sessions sorted by `start`, ascending). Durations are in seconds, matching `sumSessionsDurationTable`.

Intentionally failing tests (each fails because a stub is unimplemented):

- `getIsActive › is true once a task is started and its sub-session is running`: the stub always returns `false`.
- `getIsActive › is true again after the session is resumed`: the stub always returns `false`.
- `getTotalSessionsDuration › sums the active session's sub-sessions in seconds, excluding the pause between them`: the stub always returns `0` (expected 900).
- `getTotalSessionsDuration › ignores sub-sessions that belong to other sessions`: the stub always returns `0` (expected 600).
- `getTotalSessionsDuration › counts the running sub-session up to the current time`: the stub always returns `0` (expected 750).
- `removeSession › deletes the active session's sub-session at that chronological index`: the stub is a no-op, so the sub-session row is never deleted.
- `removeSession › index 0 is the earliest sub-session`: the stub is a no-op.
- `removeSession › the removed sub-session no longer counts toward the session's duration`: fails on both the `removeSession` and `getTotalSessionsDuration` stubs.

Passing regression guards: `getIsActive` is false with no active session and while paused; `getTotalSessionsDuration` is 0 with no active session; `removeSession` keeps the session itself and other sessions' sub-sessions.
