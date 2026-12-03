Status: resolved

Blocked by: 02, 07

# Subtask completion flow: auto-advance + "add another?" prompt

Spec: `../spec.md` (User Stories 12, 14; Implementation Decisions → `completeSubtask`).

## What

Wire the UI for completing a subtask: a complete control per/active subtask that calls `useBreakdown().completeSubtask`. On a mid-list completion the timer instantly advances to the next subtask (reset to 0:00, new session already started by `completeSubtask`). On completing the LAST incomplete subtask, show an "Add another subtask?" prompt before the parent is completed.

## Where

- `features/tasks/components/TaskTimer.tsx` / subtask list (ticket `07`).
  - Complete control → `completeSubtask(subtaskId)`.
  - When `completeSubtask` signals "last subtask", show an "Add another subtask?" prompt: on yes, open the add path (ticket `05`/`07` add) and start a session on the new subtask; on no, proceed to parent completion (reuse `useSession().complete(parentTaskId)` — ticket `09` owns the direct-complete-with-confirmation path; here the parent is completing because all subtasks are done, so no "incomplete remain" confirmation is needed).
  - Auto-advance: the new session on the next subtask is created by `completeSubtask`; the timer resets because elapsed is measured per active subtask (ticket `06`).

## Acceptance criteria

- Completing a mid-list subtask advances the prominent timer to the next subtask at 0:00 with a new session.
- Completing the last incomplete subtask shows "Add another subtask?"; declining completes the parent, accepting adds a subtask and continues.
- Manually verified in the app (spec Testing Decisions).

## Notes

The state transitions live in `useBreakdown.completeSubtask` (tested in ticket `02`); this ticket is the UI prompt + wiring. Don't duplicate the session logic.

## Comments

Resolved — implemented on integration branch `feature/task-breakdown` (tip 83e12f2) and merged. Full suite green except two pre-existing unrelated baseline failures (`formatTime` cross-day, `useActiveSessionsQuery` shared-ID). Two-axis code review (Standards + Spec) run and all findings fixed.
