Status: resolved

Blocked by: 01

# `useBreakdownPrompt` hook: overtime detection + dismiss state

Spec: `../spec.md` (Implementation Decisions → `useBreakdownPrompt`; Testing Decisions → `useBreakdownPrompt`; Further Notes — reuses the existing `fraction > 1` overtime detection, a new layer on top of `TimerDial`'s red ring, not a replacement).

## What

Presentation logic for the overtime auto-prompt. Watches elapsed time vs. estimate on the active task; fires once when overtime is crossed; tracks dismissed state so it does not re-fire.

## Where

- New `features/tasks/hooks/useBreakdownPrompt.ts`. Reads the active task's estimate (`tasks_extra.estimatedDuration`) and elapsed time (same elapsed source the timer uses). Exposes something like `{ shouldPrompt, dismiss }`.
  - Fire only when: the task HAS an estimate, elapsed > estimate, the task has NO existing breakdown (no `subtasks` rows), and the prompt has not been dismissed.
  - `dismiss()` latches dismissed state for the current task so it never re-fires this session (spec User Story 2).
- New `features/tasks/hooks/__tests__/useBreakdownPrompt.test.tsx`. Prior art: `useSession.test.tsx` pattern.

## Acceptance criteria (mirror Testing Decisions → `useBreakdownPrompt`)

- Fires when elapsed > estimate and the task has no existing breakdown.
- Does not fire when the task has no estimate.
- Does not re-fire after `dismiss()`.
- Does not fire when the task already has subtasks.
- `npm run test:ci` green.

## Notes

This is detection/state only — the actual bottom sheet rendering is ticket `05`, and wiring the prompt into the timer screen is part of `05`/`07`. May read the subtasks table directly or via `useBreakdown().getSubtasks` once `02` lands; prefer a read that keeps this hook self-contained.

## Comments

Resolved — implemented on integration branch `feature/task-breakdown` (tip 83e12f2) and merged. Full suite green except two pre-existing unrelated baseline failures (`formatTime` cross-day, `useActiveSessionsQuery` shared-ID). Two-axis code review (Standards + Spec) run and all findings fixed.
