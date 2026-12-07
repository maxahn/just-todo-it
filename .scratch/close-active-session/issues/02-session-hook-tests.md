Status: ready-for-agent
Blocked by: 01

# Session-hook tests at the hook seam

Spec §Testing Decisions. First lifecycle-hook (Session) test in the repo,
reusing the existing in-memory store harness — not new infrastructure.

## What

Drive `useSession`'s public transitions over the in-memory store with a mocked
Remote Source, asserting observable store state and `closeTask` calls.

## Where

- New `features/tasks/hooks/__tests__/useSession.test.tsx`.
- Harness: `createTestStore()` / `testStoreWrapper()` from `test-utils/testStore`;
  mock `@/features/tasks/remote` (`pullChanges`, `closeTask`) and drive the hook
  via `renderHook` inside `act` — the exact setup of `useSync.test.tsx`.

## Cases

1. Cancel, no completed Sub-Sessions → Session row deleted; all three `active*`
   cleared.
2. Cancel, a completed Sub-Session present → incomplete one discarded, completed
   one kept, Session stamped `cancelledAt`; all three `active*` cleared.
3. Complete while running → running Sub-Session stamped `end`; Session stamped
   `completedAt` + `estimatedDuration` snapshot; task `isCompleted: true`;
   `closeTask` called with the task id; all three `active*` cleared.
4. Complete while paused → no Sub-Session finish attempted (no throw); Session +
   task updated; `closeTask` called; all three `active*` cleared.

## Acceptance criteria

- All four cases pass under `npm run test:ci`.
- Assertions are on externally observable results only (store rows/values,
  `closeTask` mock calls) — never on `closeActiveSession` or internal call order.
- The three-`active*`-cleared assertion is explicit in every terminal case (this
  is the invariant the extraction exists to protect).

## Notes

Pre-existing red suites (`formatTime`, `useActiveSessionsQuery`) are unrelated;
do not let them mask these. This harness is reused by the timer-module effort.
