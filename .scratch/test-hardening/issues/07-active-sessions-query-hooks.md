Status: ready-for-agent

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
