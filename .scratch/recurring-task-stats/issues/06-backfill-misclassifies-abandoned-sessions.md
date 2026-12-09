Status: ready-for-agent

# Backfill misclassifies abandoned sessions as completed

Blocked by: 04

## Problem

`backfillSessionCompletionData` (store/util/backfillSessionCompletionData.ts:18)
marks **any** non-cancelled session with an ended sub-session as completed — it
sets `completedAt`/`estimatedDuration` on sessions the user started but never
actually finished (paused, then killed the app without completing or
cancelling).

Downstream, `useRecurringTaskStats` counts every session that has a
`completedAt` as a completed run, so these phantom completions inflate
`totalCount`/`beatCount` and skew the average for a recurring task.

## Failure scenario

1. Start a task, pause it (creates a sub-session with an `end`).
2. Kill the app without completing or cancelling.
3. On next launch, backfill sets `completedAt` + `estimatedDuration` on that
   session.
4. The recurring-task card's stats now treat it as a completed occurrence.

## Why this happens

The backfill was designed (ticket 04) to recover completion data for sessions
that predate the `completedAt` field, inferring completion from "has an ended
sub-session." But an ended sub-session only means the timer was paused/stopped,
not that the task was completed. There is no stored signal distinguishing a
completed session from an abandoned one for pre-field sessions.

## Possible directions (needs triage)

- Only backfill sessions that have a sub-session with `taskCompleted: true`
  (the sub-session field that records completion), rather than any ended one.
- Or stop inferring completion entirely and leave pre-field sessions out of the
  stats (accept that historical runs before the field was added are not counted).
- Confirm what `taskCompleted` is actually set on today (`complete()` in
  `useSession` finishes the running sub-session via `finishSubSession`, which
  writes only `end`, not `taskCompleted` — so that flag may itself be unreliable
  and part of the fix).

## Acceptance criteria (once direction chosen)

- A session that was started and paused but never completed is NOT given
  `completedAt` by the backfill.
- `useRecurringTaskStats` totals reflect only genuinely completed occurrences.
- Backfill remains idempotent.

_Source: code review of the task-lifecycle-module branch, 2026-11-29 (finding 1)._

## Triage — 2026-12-06

**Verified against code.** `backfillSessionCompletionData.ts` still infers
completion from the latest ended sub-session (finds `latestEnd` across
sub-sessions, lines ~50-54) rather than any real completion signal. Also
confirmed the ticket's suspicion: **`taskCompleted` is never written** —
`finishSubSession` (`useSession.ts:69-75`) sets only `end`, so `taskCompleted`
stays at its `false` default (schema `store/index.ts:75`) and is only ever read
by `useActiveSessionsQuery`. So "possible direction (a)" (backfill off
`taskCompleted`) would recover nothing without first wiring that flag up.
Blocker (04) is `resolved`, so this is unblocked.

**Decision (maintainer, 2026-12-06): drop inference entirely.** Chosen over
wiring up `taskCompleted` because it is the smallest, safest change and needs no
new signal. Pre-field historical sessions are accepted as not counted in
recurring stats; only sessions with a genuine `completedAt` count.

**Labeled `ready-for-agent`.** Scope:

- Remove (or neuter) `backfillSessionCompletionData` and its invocation so no
  session gets a synthesized `completedAt` from an ended sub-session.
- `useRecurringTaskStats` already counts only sessions with `completedAt`; after
  this change those are solely the genuinely-completed ones, so no stats-side
  logic change is needed beyond confirming behavior.
- Remove/adjust the backfill's tests accordingly; keep
  `computeRecurringTaskStats` tests green.

Acceptance criteria above still hold (abandoned session gets no `completedAt`;
totals reflect only genuine completions). The "idempotent backfill" criterion is
moot once inference is removed.
