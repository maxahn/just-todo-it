# 03 — Read seam: filter per-task session reads by current `dueDate`

Status: resolved
Blocked by: 01

## Context

Spec: `.scratch/recurring-task-session-scope/spec.md` (Implementation Decisions §4, §5, §6; Testing Decisions §2).

Red tests already written and failing on `main`:

- `store/hooks/queries/__tests__/useActiveSessionsQuery.test.tsx` — `"hides sessions whose occurrenceDate does not match the task's current dueDate"`
- `store/hooks/queries/__tests__/useActiveSessionsQuery.test.tsx` — `"hides pre-migration sessions (no occurrenceDate cell) when task has a dueDate"`
- `store/hooks/queries/__tests__/useActiveSessionsQuery.test.tsx` — `"a non-recurring task with no dueDate shows sessions with no occurrenceDate"`
- `store/hooks/queries/__tests__/useActiveSessionsQuery.test.tsx` — `"updates to the new occurrence when the task's dueDate advances"`

## Change

Three places read Sessions keyed only by `taskId` today. All three gain the same occurrence filter: a Session is shown only when its `occurrenceDate` equals the task's current `dueDate`. Tasks with no `dueDate` and Sessions with no `occurrenceDate` both resolve to `""`, so the filter is a no-op for non-recurring and ad-hoc tasks.

1. `store/hooks/queries/useActiveSessionsQuery.ts` — `useActiveSessionsQuery(taskId)`
   - Read the task's current `dueDate` reactively (e.g. `useCell(TASK_TABLE_ID, taskId, "dueDate")`), normalise `undefined`/`""`→`""`, and include it in the TinyBase query's `where` clauses (both `taskId` and `occurrenceDate` match on the joined `SESSION_TABLE_ID`).
   - The query definition must re-register when `dueDate` changes so the result table updates on the next sync — add `dueDate` to the `useEffect` deps (and to the `queryId` or the where closure, whichever keeps the query hot while `dueDate` churns).
   - All existing consumers of this hook (`useActiveTaskSessionsTable`, `useActiveTaskSessionIds`, `useLatestActiveTaskSession`) inherit the filter for free.

2. `store/hooks/queries/useDashboard.ts` — `useTaskTimeSpent(taskId)`
   - Same filter applied to its in-memo pass over `SESSION_TABLE_ID`. Read `tasks.dueDate` through `useTable(TASK_TABLE_ID)` (already loaded nearby) or a targeted `useRow`/`useCell`, and skip sessions whose `occurrenceDate` doesn't match.
   - Keep the shape identical: return `number` (seconds), and stay inside the existing `useMemo`.

3. `features/tasks/components/SubtaskCompletionSummary.tsx`
   - Add the same filter to the `sessions` build-up at the top of the component for consistency with the two reads above. Rationale: the summary is rendered immediately after completion (before the next sync), so a bug here is latent; the one-line defensive filter keeps the three reads in lockstep (see spec Further Notes §4).

## Not in scope

- Any change to `useActiveSubSessionsQuery` — it keys on `sessionId`, not `taskId`, and is already occurrence-scoped by construction.
- Any change to `useRecurringTaskStats` — it is deliberately cross-occurrence; ticket 04's regression test guards that.
- Any new test files — the red tests above are the contract; add nothing beyond them.
- Any change to `TaskListItem` / `CompletedTodaySection` — they consume `useTaskTimeSpent`, so they're updated transitively.
- The pre-existing `useActiveSessionsQuery` / `useActiveSubSessionsQuery` query-id collision (spec Out of Scope §6).

## Acceptance

- All four red tests listed above now pass.
- `useActiveTaskSessionsTable` returns:
  - `{}` for a recurring task with only prior-occurrence sessions;
  - the current-occurrence rows after `store.setCell(TASK_TABLE_ID, id, "dueDate", <new>)` fires, without the hook unmounting.
- Existing tests in `useActiveSessionsQuery.test.tsx` and `useDashboard.test.tsx` continue to pass.
- `pnpm typecheck` passes.

## Comments

- Resolved on integration branch `feat/session-occurrence-scope` (commits bff7d5b, de4d503). All four red tests pass. Follow-up polish in de4d503: stable `queryId` (no dueDate suffix) and `useCell` instead of `useTable` in `useTaskTimeSpent` per code review.
