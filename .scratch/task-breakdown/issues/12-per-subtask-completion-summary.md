Status: resolved

Blocked by: 02

# Per-subtask completion summary

Spec: `../spec.md` (User Stories 22, 24; Out of Scope — nothing beyond the per-subtask completion summary).

## What

When all subtasks finish, show a summary of each subtask's name, time, and distractions, plus a parent total. Distractions logged during a subtask are attributed to that subtask's session (follows from sessions carrying `subtaskId` — verify the distraction logging path writes to the active session).

## Where

- A summary view shown on parent completion of a broken-down task (new component under `features/tasks/components/`, surfaced from the completion flow in ticket `08`/`09`, or the summary screen `app/tabs/(tabs)/summary/index.tsx` if that fits better).
  - For each subtask: name, total time (sum of its sessions' sub-sessions — reuse `sumSessionsDurationMs`/`sumSessionsDurationTable` filtered by the subtask's sessions), and distraction count (sum of `distractions` / sub-session `distractionCount` for the subtask's session). Plus a parent total across all subtasks.
  - Confirm distractions are attributed via the active session (which now carries `subtaskId`); if the distraction-logging path needs no change, note that.

## Acceptance criteria

- The summary lists each subtask with name, time, and distractions, and a parent total.
- Per-subtask aggregation is driven by sessions' `subtaskId`. If a pure aggregation helper is introduced, unit-test it (prior art: `sumSessionsDurationMs.test.ts`).
- Manually verified in the app.

## Notes

Keep deeper subtask analytics out (spec Out of Scope). Prefer a tested pure helper for the per-subtask rollup.

## Comments

Resolved — implemented on integration branch `feature/task-breakdown` (tip 83e12f2) and merged. Full suite green except two pre-existing unrelated baseline failures (`formatTime` cross-day, `useActiveSessionsQuery` shared-ID). Two-axis code review (Standards + Spec) run and all findings fixed.
