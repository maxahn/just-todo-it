Status: resolved

Blocked by: 02, 06

# Subtask list in timer view + add / remove / switch

Spec: `../spec.md` (User Stories 7, 13, 16, 17; Implementation Decisions → "Subtask list in timer view", "Breakdown entry points" item 2).

## What

Below the timer, a scrollable list of the parent's subtasks with completion state. Tapping an incomplete subtask switches to it (ends current session, starts a new one on the tapped subtask). An "Add subtask" button is always visible at the bottom. Also add the overflow-menu "Break down task" entry point (opens the ticket `05` sheet).

## Where

- `features/tasks/components/TaskTimer.tsx` (and/or a new child list component in `features/tasks/components/`).
  - Render `useBreakdown().getSubtasks(activeTaskId)`; show completion state and the active one.
  - Tap incomplete subtask → switch: end current session + start new session on tapped subtask. Use a `useBreakdown` capability for this (same mechanism as `completeSubtask`'s advance, minus marking complete) — add a `switchToSubtask(subtaskId)` to `useBreakdown` if not already present, with a unit test at that seam.
  - "Add subtask" button → `useBreakdown().addSubtask` (or opens the sheet for a single add — keep it lightweight).
  - Allow deleting a not-yet-started, incomplete subtask → `useBreakdown().removeSubtask` (it already rejects completed/active ones).
  - Overflow menu item "Break down task" opens the breakdown sheet (ticket `05`) when the task has no breakdown yet.

## Acceptance criteria

- Subtask list renders below the timer with completion state; "Add subtask" always visible.
- Tapping an incomplete subtask switches the active session to it (new session with that `subtaskId`; previous session ended).
- Removing a not-started subtask works; removing a completed/active one is rejected.
- Overflow "Break down task" opens the sheet.
- If `switchToSubtask` is added to `useBreakdown`, it has a hook-seam test (ends current session, starts new on target subtask). Manually verified in the app otherwise.

## Notes

Keep switch/add/remove logic in `useBreakdown`; this ticket is mostly wiring + list presentation.

## Comments

Resolved — implemented on integration branch `feature/task-breakdown` (tip 83e12f2) and merged. Full suite green except two pre-existing unrelated baseline failures (`formatTime` cross-day, `useActiveSessionsQuery` shared-ID). Two-axis code review (Standards + Spec) run and all findings fixed.
