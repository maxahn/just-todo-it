Status: ready-for-agent

# TasksContext session lifecycle tests: cancelSession, toggleIsTaskPaused, finishSession

Blocked by: 04

## What

Spec user stories 4–6 (`.scratch/test-hardening/spec.md`). Use the harness from ticket 04.

## Where

- `features/tasks/contexts/__tests__/TasksContext.lifecycle.test.tsx` (new file, kept separate from 04's file to avoid merge conflicts)

## Acceptance criteria

- cancelSession deletes every sub-session of the session, including ones added in the same tick or between renders (the stale-snapshot race).
- toggleIsTaskPaused running → paused → resumed: pausing ends the current sub-session, and resuming starts a new one for the same session.
- finishSession with no active sub-session fails explicitly and does not silently corrupt state.
- A test that exposes a bug stays as a failing `test()`.
