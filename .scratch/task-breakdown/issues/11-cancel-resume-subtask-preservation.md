Status: resolved

Blocked by: 02

# Cancel / resume with subtask preservation + auto-start on first incomplete

Spec: `../spec.md` (User Stories 18, 19, 23; Implementation Decisions → "Cancel preserves subtask progress").

## What

Cancelling during subtask work keeps the subtask rows and their completed sessions (same cancel semantics as today — only the incomplete sub-session is discarded). On resuming / starting a broken-down task, the session auto-starts on the first incomplete subtask.

## Where

- Confirm `useSession().cancel` already preserves `subtasks` rows and completed sessions (it only touches sub-sessions / the active session). It should need NO change — add/keep a `useBreakdown` or `useSession` test asserting cancel leaves `subtasks` and completed subtask sessions intact.
- The start path: when a task that already has a breakdown is started (from `MissionTask`/task detail, and via the `current-task/index.tsx` initialize flow), auto-start the session on the FIRST incomplete subtask — i.e. `start(taskId, firstIncompleteSubtaskId)` instead of a bare `start(taskId)`. Centralize this "pick first incomplete subtask" selection (a pure helper or a `useBreakdown` method) so both the resume path and ticket `08`/`13` reuse it.

## Acceptance criteria

- Cancelling mid-subtask preserves `subtasks` rows and any completed subtask sessions (test at the hook seam).
- Starting a task that has a breakdown opens a session attributed to the first incomplete subtask (User Story 23). Verified at the seam (first-incomplete selection helper) + manually in the app.

## Notes

Don't change cancel semantics — just prove preservation and route the start through first-incomplete selection.

## Comments

Resolved — implemented on integration branch `feature/task-breakdown` (tip 83e12f2) and merged. Full suite green except two pre-existing unrelated baseline failures (`formatTime` cross-day, `useActiveSessionsQuery` shared-ID). Two-axis code review (Standards + Spec) run and all findings fixed.
