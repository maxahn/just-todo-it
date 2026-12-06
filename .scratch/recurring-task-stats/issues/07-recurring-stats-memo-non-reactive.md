Status: ready-for-agent

# useRecurringTaskStats reads session data non-reactively

Blocked by: 03

## Problem

`useRecurringTaskStats` (features/tasks/hooks/useRecurringTaskStats.ts:28-29,
inside the `useMemo` at line 25) reads `store.getTable(SESSION_TABLE_ID)` (and
`SUB_SESSION_TABLE_ID`) imperatively inside a `useMemo` keyed only on
`[store, taskId]` (deps at line 33). The `store` reference is stable and
TinyBase mutates tables in place, so the memo never recomputes when session
rows change or when the persister finishes loading. The stats on a visible
recurring-task card can show stale or missing (`null`) values even after the
relevant completed sessions exist in the store.

## Failure scenario

1. Open a recurring task's card before the SQLite persister has finished
   hydrating the sessions table.
2. The memo runs once against the empty/partial table and caches `null` (or
   partial) stats.
3. Persister load completes (mutates the table in place) — but `[store, taskId]`
   is unchanged, so the memo does not recompute. The card keeps showing the
   stale/empty stats.

Also reproduces if a session for the same recurring task completes while its
card is on screen: the new completion does not flow into the displayed stats.

## Fix direction

Read session/sub-session data through TinyBase's reactive hooks (e.g. a query +
`useResultTable` / `useResultRowIds`, or `useTable`) so the component
re-renders and recomputes when the underlying rows change, instead of reading
the store imperatively inside `useMemo`. Keep the pure computation
(`computeRecurringTaskStats`) as-is and feed it the reactively-read rows.

## Acceptance criteria

- Stats recompute when sessions/sub-sessions for the task change or finish
  loading, with the card visible.
- No reliance on `store.getTable` inside a `useMemo` keyed on a stable store ref.
- `computeRecurringTaskStats` unit tests remain green.

_Source: code review of the task-lifecycle-module branch, 2026-11-29 (finding 2)._

## Triage — 2026-12-06

**Verified against code.** `useRecurringTaskStats.ts:25-33` still reads
`store.getTable(SESSION_TABLE_ID)` / `SUB_SESSION_TABLE_ID` imperatively inside a
`useMemo` keyed on the stable `[store, taskId]`, so the memo never recomputes on
in-place table mutation (persister hydration or a new completion while the card
is visible). Bug and failure scenario confirmed. Blocker (03) is `resolved`, so
this is unblocked.

**Labeled `ready-for-agent`:** fix direction is clear and self-contained —
read session/sub-session rows via reactive TinyBase hooks (query +
`useResultTable`/`useResultRowIds`, or `useTable`) and feed them to the existing
pure `computeRecurringTaskStats`. Acceptance criteria and test-green requirement
are already specified above.
