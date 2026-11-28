Status: resolved

# useActiveSessionsQuery / useActiveSubSessionsQuery tests

Blocked by: 04

## What

Spec user stories 8 and 9 (`.scratch/test-hardening/spec.md`). Ticket 04 installs `@testing-library/react-native`; reuse its harness pieces where they fit.

## Where

- `store/hooks/queries/__tests__/useActiveSessionsQuery.test.tsx` (new)

## Acceptance criteria

- Results filter correctly by task ID (sessions query) and by session ID (sub-sessions query).
- A test exposes the query ID collision: `useActiveSubSessionsQuery` uses the `activeTaskSessions` prefix, so using both hooks with the same ID clobbers one of them.
- A test that exposes a bug stays as a failing `test()`.

## Comments

Done. Tests in `store/hooks/queries/__tests__/useActiveSessionsQuery.test.tsx` (uses `createTestStore()` from `@/test-utils/tasksProviderHarness` with `renderHook` + a TinyBase `Provider` wrapper; no harness changes). Covered: filtering by task ID (via `useActiveTaskSessionsTable`) and by session ID (via `useActiveSubSessionsTable`), empty results, reactivity to sub-sessions added after mount, and switching the ID on rerender. All 8 of these pass.

Intentionally failing tests (bug exposed):

- `using both queries at once › a task ID and a session ID with the same value get distinct query IDs`: `useActiveSubSessionsQuery` builds its ID from `QUERY_ID.activeTaskSessions` instead of `QUERY_ID.activeTaskSubSessions`, so both hooks return `activeSessions_x`.
- `using both queries at once › each query keeps its own results when the IDs share a value`: same collision; the sub-sessions definition overwrites the sessions definition, so the sessions query returns the session's sub-sessions instead of the task's. A realistic trigger is both hooks mounted with the default `""` IDs (Summary screen plus TaskTimer).

Observed but out of scope for this ticket: `useLatestActiveTaskSession` passes sub-session row IDs (the sessions query's result rows are sub-sessions) to `useRow(SESSION_TABLE_ID, ...)`, so it looks up the wrong table. It is currently unused.
