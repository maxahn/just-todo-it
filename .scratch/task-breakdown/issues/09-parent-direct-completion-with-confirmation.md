Status: resolved

Blocked by: 02, 06

# Parent direct completion with confirmation

Spec: `../spec.md` (User Story 15; Implementation Decisions → "Parent completion").

## What

Let the user complete the parent task directly while incomplete subtasks remain, behind a confirmation dialog. On confirm, all incomplete subtasks are marked completed and the parent completes normally (closed in Todoist via the existing `useSession().complete`).

## Where

- Mark-complete affordances: `MarkCompleteButton` used in `TaskTimer.tsx`, and the complete button in `MissionTask.tsx`.
  - When the task has a breakdown with incomplete subtasks and the user taps complete, show a confirmation dialog ("Complete task? N subtasks are unfinished."). On confirm: mark all incomplete `subtasks` rows `isCompleted` (add a `completeParentWithSubtasks(taskId)` or similar to `useBreakdown`, with a hook-seam test), then call the existing `useSession().complete(taskId)` (which closes the task remotely and finishes the session).
  - When the task has no breakdown, behavior is unchanged (no extra dialog).

## Acceptance criteria

- Completing a broken-down task with incomplete subtasks prompts for confirmation; confirming marks all incomplete subtasks completed and completes the parent (remote close happens via `complete`).
- Non-broken-down tasks complete exactly as today (no dialog).
- The subtask-marking helper added to `useBreakdown` has a hook-seam test (all incomplete subtasks for the parent become `isCompleted`). UI dialog verified manually.

## Notes

Reuse `useSession().complete` for the actual parent close — don't reimplement remote close. Keep the "mark all incomplete subtasks complete" step in `useBreakdown`.

## Comments

Resolved — implemented on integration branch `feature/task-breakdown` (tip 83e12f2) and merged. Full suite green except two pre-existing unrelated baseline failures (`formatTime` cross-day, `useActiveSessionsQuery` shared-ID). Two-axis code review (Standards + Spec) run and all findings fixed.
