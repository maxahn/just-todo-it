Status: resolved

Blocked by: 02, 05

# Task detail breakdown entry point (pre-session)

Spec: `../spec.md` (User Stories 3, 23; Implementation Decisions → "Breakdown entry points" item 3).

## What

Add a "Break down into subtasks" action to the task detail view so the user can plan the work up front, before starting. It opens the same breakdown sheet (ticket `05`); `createBreakdown` runs with no active session (pre-session branch). Starting the task then auto-starts on the first incomplete subtask (shared with ticket `11`).

## Where

- `features/tasks/components/MissionTask.tsx` (the task detail card rendered by `app/tabs/(tabs)/current-task/index.tsx`).
  - Add a "Break down into subtasks" action that opens the breakdown sheet (ticket `05`).
  - When the task already has a breakdown, reflect that (e.g. show the subtask count / disable re-breakdown — breakdowns are permanent per spec) and ensure "Start Task" routes through first-incomplete selection (ticket `11`).

## Acceptance criteria

- Task detail shows a "Break down into subtasks" action that opens the sheet; confirming creates subtasks with no active session (no session row created/modified).
- Starting a pre-broken-down task lands on the first incomplete subtask (User Story 23).
- Manually verified in the app.

## Notes

Reuse the ticket `05` sheet and ticket `11` first-incomplete selection — no new logic beyond wiring.

## Comments

Resolved — implemented on integration branch `feature/task-breakdown` (tip 83e12f2) and merged. Full suite green except two pre-existing unrelated baseline failures (`formatTime` cross-day, `useActiveSessionsQuery` shared-ID). Two-axis code review (Standards + Spec) run and all findings fixed.
