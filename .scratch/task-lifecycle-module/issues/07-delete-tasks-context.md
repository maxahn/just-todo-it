Status: ready-for-agent
Blocked by: 06

# Delete the old TasksContext module + Mission hook + provider-based tests

Spec §"Deletions". Once no consumer imports them (06), remove the dead code.

## Delete
- `features/tasks/contexts/TasksContext.tsx` (provider + context + stubs).
- `features/tasks/hooks/useActiveMission.ts` (the "Mission"-named re-export).
- `features/tasks/contexts/__tests__/TasksContext.test.tsx`
- `features/tasks/contexts/__tests__/TasksContext.lifecycle.test.tsx`
- `features/tasks/contexts/__tests__/TasksContext.stubs.test.tsx`
- `test-utils/tasksProviderHarness.tsx` (renders the deleted provider).

## Rationale
- The three stubs (`getIsActive`, `getTotalSessionsDuration`, `removeSession`)
  die with the context (spec: removed, not implemented — so the stubs test,
  which asserts they should be implemented, is obsolete).
- The lifecycle seam is DEFERRED to the follow-up store-consolidation effort
  (spec Testing Decisions) — we do NOT port these provider tests to the new
  hooks now.
- Check `test-utils/testStore.tsx` is still referenced elsewhere before touching
  it; leave it if other tests use it.

## Done when
- Files removed; `grep -r "TasksContext\|TasksProvider\|useActiveMission\|
  tasksProviderHarness"` returns nothing (outside .scratch). No new typecheck/
  test failures vs baseline (the 3 deleted suites simply no longer run).
