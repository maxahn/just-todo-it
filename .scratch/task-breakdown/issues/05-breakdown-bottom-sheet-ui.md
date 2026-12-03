Status: resolved

Blocked by: 02

# Breakdown bottom sheet UI

Spec: `../spec.md` (User Stories 5–7, 9; Implementation Decisions → "Breakdown entry points", "Minimum 2 subtasks").

## What

The shared bottom sheet that all three entry points open. Lets the user name subtasks (first pre-filled "Part 1"), add at least one more, optionally set a per-subtask estimate, and confirm — calling `useBreakdown().createBreakdown`.

## Where

- New component under `features/tasks/components/` (e.g. `BreakdownSheet.tsx`). Use the existing Gluestack `Actionsheet` primitives (see `TaskTimer.tsx` for usage) so it appears as a bottom sheet over the timer, keeping the timer visible (User Story 5).
- First subtask pre-populated with placeholder title "Part 1" (User Story 6). "Add subtask" control inside the sheet. Optional estimated-duration input per subtask (reuse `FlexibleDurationInput`/`TaskEstimateCard` patterns if they fit).
- Confirm is disabled until there are ≥ 2 subtasks with non-empty titles (enforces the minimum; `createBreakdown` also rejects < 2 as a backstop).
- Expose the sheet so the timer screen (ticket `07`) and task detail (ticket `13`) can open it; the overtime prompt (ticket `04`) also opens it.

## Acceptance criteria

- Opening the sheet shows one pre-filled "Part 1" subtask and an add control.
- Cannot confirm with fewer than 2 subtasks.
- Confirm calls `createBreakdown(taskId, subtasks)` with titles and any per-subtask estimates, then closes.
- Manually verified in the app (no component-test harness in this repo — see spec Testing Decisions): sheet appears over the timer, timer stays visible, subtasks are created.

## Notes

UI ticket — no new hook test surface. Keep the business logic in `useBreakdown`; the sheet is presentation only.

## Comments

Resolved — implemented on integration branch `feature/task-breakdown` (tip 83e12f2) and merged. Full suite green except two pre-existing unrelated baseline failures (`formatTime` cross-day, `useActiveSessionsQuery` shared-ID). Two-axis code review (Standards + Spec) run and all findings fixed.
