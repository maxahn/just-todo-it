# Task Lifecycle Module — implementation map

Spec: [spec.md](./spec.md). Integration branch: `refactor/task-lifecycle-module`
(forked from `refactor/task-life-cycle`, where the groundwork — GLOSSARY Active
Task/Remote Source, ADR 0001, ADR 0002 — already lives).

Behavior-preserving structural refactor. Dissolve `TasksContext` into three
plain hooks over TinyBase: **Active Task**, **Session**, **Sync**. Introduce a
`TaskRemoteSource` seam. Remove dead stubs + dead UI. Retire "Mission" vocab in
hook/file names (component rename is out of scope).

## Baseline (captured before any change — this is the gate)

Baseline is already RED from pre-existing issues unrelated to this refactor.
The gate is **no NEW failures vs. baseline**, plus the manual smoke.

- `npx tsc --noEmit`: FAILS pre-existing — gluestack `components/ui/{toast,tooltip}`,
  `use-break-point-value` (tailwind.config default export), and `global` not
  defined in `jest.setup.ts` / auth `__tests__` / `syncTasksFromApi.test.ts`.
- `npx jest --ci`: 7 suites red at baseline:
  - `__tests__/sortTasks.test.ts` (pre-existing sort-stability/mutation bugs)
  - `features/tasks/utils/__tests__/formatTime.test.ts` (cross-day spacing bug)
  - `store/util/__tests__/fetchAndFormatTasksFromApi.test.ts`
  - `store/util/__tests__/syncTasksFromApi.test.ts`
  - `store/hooks/queries/__tests__/useActiveSessionsQuery.test.tsx`
  - `features/tasks/contexts/__tests__/TasksContext.test.tsx` (completeTask API-fail cases)
  - `features/tasks/contexts/__tests__/TasksContext.stubs.test.tsx` (stubs red by design)
  - green: formatUnit, getPriorityColor, isOverdue, getNextTaskId, sumSessionsDurationMs,
    computeRecurringTaskStats, useRecurringTaskStats, refetchTasks, fetchAndSync,
    bugs tests, backfill, TasksContext.lifecycle.
- The three `contexts/__tests__/*` suites + `test-utils/tasksProviderHarness.tsx`
  test the provider being deleted; they go away with ticket 07 (per spec: lifecycle
  seam is deferred, not rebuilt here).

## Task graph (frontier = open + unblocked)

- 01 remote-source-seam            — blocked by: none
- 02 promote-isSyncing-value       — blocked by: none
- 03 active-task-hook              — blocked by: none
- 04 session-hook                 — blocked by: 01
- 05 sync-hook                    — blocked by: 01, 02
- 06 migrate-consumers-and-layout — blocked by: 03, 04, 05
- 07 delete-tasks-context         — blocked by: 06
- 08 update-reference-docs        — blocked by: none (doc-only; do last to match final state)

## Decisions-so-far
(append gist + pointer as each ticket resolves)
