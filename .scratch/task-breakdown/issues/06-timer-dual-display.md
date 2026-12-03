Status: resolved

Blocked by: 02

# Timer dual display: subtask elapsed + parent total

Spec: `../spec.md` (User Stories 10, 11; Implementation Decisions → "Timer display").

## What

When a subtask is active (the active session has a `subtaskId`), `TaskTimer` shows two timers: the subtask elapsed time (prominent, with its own optional estimate ring) and the parent task total (secondary, smaller). Subtask overtime uses a subtle color change only — no breakdown prompt for subtasks (no nesting).

## Where

- `features/tasks/components/TaskTimer.tsx` — currently renders one `Stopwatch` with `offset` (from `sumSessionsDurationTable` over the active session's sub-sessions) and `estimatedSeconds` from `tasks_extra`.
  - When the active session has a `subtaskId`: the prominent timer measures the active subtask's elapsed time, using the subtask's own `estimatedDuration` (if any) for its ring; add a secondary, smaller readout of the parent total (sum across the task's sessions — see `useActiveSessionsQuery`/`sumSessionsDurationMs` helpers for the parent-level aggregation).
  - When no subtask is active: unchanged single-timer behavior.
  - Subtask overtime → subtle color change only (reuse the `fraction > 1` idea from `TimerDial`/`Stopwatch`), NOT the breakdown prompt.

## Acceptance criteria

- With an active subtask: prominent subtask timer + secondary parent-total readout both visible; subtask ring uses the subtask estimate.
- Without a subtask: timer behaves exactly as today.
- Subtask overtime shows a color change, no prompt.
- Manually verified in the app (spec Testing Decisions — no component harness).

## Notes

This ticket and tickets `07`/`08`/`09` all touch `TaskTimer.tsx`; they are sequenced (07 blocked by 06, 08 by 07, 09 by 06) to avoid stacking merge conflicts in the same file.

## Comments

Resolved — implemented on integration branch `feature/task-breakdown` (tip 83e12f2) and merged. Full suite green except two pre-existing unrelated baseline failures (`formatTime` cross-day, `useActiveSessionsQuery` shared-ID). Two-axis code review (Standards + Spec) run and all findings fixed.
