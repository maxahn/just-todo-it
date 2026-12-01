Status: resolved
Blocked by: 02, 03, 04, 05

# Tests: adapter, merge, reconcile, sort

## What

Cover the new behaviour and, critically, the invariants that are easy to regress.

## Where / cases

- `formatTask` (`store/util/__tests__/formatTask.test.ts`) — translation incl. `is_deleted` and `checked`.
- `pullChanges` (`features/tasks/remote/__tests__/TodoistRemoteSource.test.ts`):
  - null/empty token → `sync_token="*"`; stored token passed through.
  - body is form-urlencoded, `resource_types` a JSON-array string.
  - deleted item → `TaskChange.isDeleted === true`.
  - invalid-token response → single `"*"` retry, `isFullSync: true`.
  - network failure → rejects (no retry).
- `useSync` merge (`features/tasks/hooks/__tests__/useSync.test.tsx` or a merge util test):
  - incremental upsert keeps untouched rows.
  - `is_deleted` removes `tasks` row **and** `tasks_extra` row; leaves a matching `sessions` row intact.
  - `syncToken` written only on success, same transaction.
  - **thrown `pullChanges` leaves `tasks`, `tasks_extra`, `syncToken` unchanged** (the core offline invariant — assert explicitly).
  - never calls `setTable`.
- Full-sync reconcile (ticket `04`):
  - full sync prunes absent tasks + their `tasks_extra`, preserves sessions.
  - empty full sync empties `tasks`.
  - incremental sync keeps tasks absent from the partial payload.
- Read-time sort (ticket `05`): comparator over stored rows produces the expected order; list re-sorts on row change.

## Acceptance criteria

- All cases above pass under `npm run test:ci`.
- The offline-invariant test and the incremental-vs-full deletion tests are present and explicit (these are the regressions that would quietly reintroduce data loss).

## Comments

- 2026-11-29 — Resolved: all required cases implemented alongside their feature tickets (formatTask/pullChanges in 30f5258; merge + offline invariant + no-setTable in 6f5000d; reconcile in dbe9f21; sort in e704980). Final suite: 143 passing, all sync tests green. The only 2 failing suites (formatTime, useActiveSessionsQuery) pre-exist on the base and are unrelated to sync.
