Status: resolved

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

## Comments

Done. Tests in `features/tasks/contexts/__tests__/TasksContext.lifecycle.test.tsx` (17 tests, 13 pass, 4 fail on purpose). Harness unchanged.

Intentionally failing tests (bugs exposed):

- `cancelSession › deletes a sub-session started in the same tick as the cancel`: the stale-snapshot race. `cancelSession` deletes sub-sessions from the `useResultTable` snapshot of the last render, so a sub-session started by a resume in the same tick survives, orphaned under a deleted session.
- `cancelSession › deletes a sub-session added to the store since the provider last rendered`: same race. Any sub-session row written to the store after the last render is missed.
- `toggleIsTaskPaused › cancelling a paused session does not leave the next session paused`: neither `cancelSession` nor `startTask` resets `isTimerPaused`. The next session starts with a running sub-session while the timer reads paused, so the next toggle "resumes" and starts a second running sub-session.
- `finishSession › with no active sub-session (timer paused) › completing the paused task still ends the session and clears the active task`: `completeTask` calls `finishSession`, which throws "No active sub session" when paused. By then the task is already closed in Todoist and marked completed, but `activeSessionId` and `activeTaskId` stay set.

The direct `finishSession` error path (paused or no session) already fails explicitly and leaves the store untouched; those tests pass as regression guards.
