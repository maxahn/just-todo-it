Status: resolved

Blocked by: 01, 03

# `useBreakdown` hook: subtask CRUD + session re-attribution

Spec: `../spec.md` (Implementation Decisions → `useBreakdown`; Testing Decisions → `useBreakdown` — this is the **primary test surface**).

## What

The primary logic seam for breakdown. A plain hook over TinyBase (no context/provider — ADR 0001), same shape as `useActiveTask`/`useSession`.

## Where

- New `features/tasks/hooks/useBreakdown.ts`. Public interface:
  - `createBreakdown(taskId, subtasks: { title; estimatedDuration? }[])` — rejects fewer than 2; inserts `subtasks` rows with sequential `order` (0-based); if there is an active session (`activeSessionId`), set that session's `subtaskId` to the FIRST subtask's id (re-attribution — do NOT create a new session, do NOT set `completedAt`/`cancelledAt`). If no active session, just insert rows.
  - `addSubtask(taskId, title)` — append with `order` = current max + 1.
  - `removeSubtask(id)` — delete the row; REJECT if the subtask `isCompleted` or has an active session (its id is the active session's `subtaskId`).
  - `getSubtasks(taskId)` — subtasks for the parent in `order`, with completion state.
  - `completeSubtask(subtaskId)` — end the current session (reuse `useSession` primitives / same completion semantics), mark the subtask `isCompleted`, then: if an incomplete subtask remains, start a new session on the next one via `useSession().start(parentTaskId, nextSubtaskId)`; if it was the LAST incomplete subtask, end the session and signal "last subtask" to the caller (return a flag/discriminated result — do NOT auto-complete the parent; the UI handles the "add another?" prompt, ticket `08`).
- `features/tasks/hooks/__tests__/useBreakdown.test.tsx` — new. Prior art: `useSession.test.tsx` (`createTestStore` + `testStoreWrapper` + `renderHook`).

## Acceptance criteria (mirror Testing Decisions → `useBreakdown`)

- `createBreakdown` with an active session: rows created; active session's `subtaskId` set to first subtask id; session not interrupted (no new `completedAt`/`cancelledAt`, no new session row).
- `createBreakdown` without an active session: rows created; no session modification.
- `createBreakdown` rejects < 2 subtasks.
- `addSubtask` appends with correct `order`; `removeSubtask` deletes the row.
- `removeSubtask` rejects a completed subtask or one with an active session.
- `completeSubtask` mid-list: marks completed, ends current session, starts new session on next incomplete subtask with correct `subtaskId`.
- `completeSubtask` on last incomplete: marks completed, ends session, signals "last subtask" (no parent auto-complete).
- `getSubtasks` returns subtasks in order with completion state.
- Optional `estimatedDuration` set on creation is reflected on the row.
- `npm run test:ci` green.

## Notes

Orchestrate via `useSession` primitives rather than duplicating session lifecycle. Full words only: `subtask` vs `subSession`.

## Comments

Resolved — implemented on integration branch `feature/task-breakdown` (tip 83e12f2) and merged. Full suite green except two pre-existing unrelated baseline failures (`formatTime` cross-day, `useActiveSessionsQuery` shared-ID). Two-axis code review (Standards + Spec) run and all findings fixed.
