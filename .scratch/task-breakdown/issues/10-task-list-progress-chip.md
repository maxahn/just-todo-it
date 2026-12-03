Status: resolved

Blocked by: 02

# Task list progress indicator chip

Spec: `../spec.md` (User Story 21; Implementation Decisions → "Task list indicator").

## What

Broken-down tasks in the today list show a chip like "2/4" (completed vs. total subtask count) next to the task title, so status is visible without entering the task.

## Where

- The today list: `app/tabs/(tabs)/today/index.tsx` and the row component `features/tasks/components/TaskListItem.tsx` (confirm which renders the today rows).
  - For each task, read its subtasks (via `useBreakdown().getSubtasks(taskId)` or a direct subtasks-table read) and, when there is a breakdown (≥ 1 subtask), render a chip showing `<completed>/<total>`.
  - No chip when the task has no breakdown.

## Acceptance criteria

- A broken-down task shows a `completed/total` chip; count updates as subtasks complete.
- Tasks without a breakdown show no chip.
- Manually verified in the app (spec Testing Decisions — no component harness). If a small pure helper computes the count, unit-test that helper.

## Notes

Prefer a tiny pure helper for "completed/total from subtasks" so it can be unit-tested at a seam.

## Comments

Resolved — implemented on integration branch `feature/task-breakdown` (tip 83e12f2) and merged. Full suite green except two pre-existing unrelated baseline failures (`formatTime` cross-day, `useActiveSessionsQuery` shared-ID). Two-axis code review (Standards + Spec) run and all findings fixed.
