Status: ready-for-agent
Blocked by: 01

# Return domain objects from read hooks; drop consumer casts

Spec §"Hooks return domain objects, not raw rows" and §"No behavior change".

## What

Repoint the read hooks to build domain objects via the `01` mappers, and remove
the `as` / `as unknown as` casts from their consumers.

## Where

- `store/hooks/queries/useTasks.tsx` (`useSortedIncompleteTasks`): build `Task`
  objects via `rowToTask` and feed the comparator the checked shape instead of
  casting each result row to `Pick<Task, "dueDate" | "priority">` inline.
- `store/hooks/queries/useActiveSessionsQuery.ts` (active-sub-session reads used
  by the timer): return `SubSession` domain objects via `rowToSubSession`.
- `features/tasks/hooks/useSession.ts`: route the inline reads (the
  `estimatedDuration` cell, the `activeSessionId` value) through typed accessors
  so the `as number | undefined` / `as string` casts leave the hook body.
- `features/tasks/components/TaskTimer.tsx`: stop casting `useRow(...)` results
  to `Task` / `TaskExtra` / `SubSession` — consume the domain-returning hooks.

## Acceptance criteria

- No consumer contains an `as` / `as unknown as` cast whose only purpose is to
  turn a TinyBase row/cell/value into a domain type.
- Sort order, which tasks are shown, and all timer math are unchanged (behavior
  preserved — verify by typecheck, lint, and existing green tests).
- Read hooks expose domain objects, not raw result rows.

## Notes

Behavior-preserving. Where `TaskTimer` is refactored by the timer-module effort,
this ticket only needs to ensure the reads it keeps are domain-typed; the larger
extraction is tracked separately. Do not change domain field contents beyond the
drift reconciliation in `02`.
