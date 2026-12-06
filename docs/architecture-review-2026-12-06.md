# Architecture Review — 2026-12-06 (incremental-sync follow-on)

## Summary

Candidates that surfaced while shipping the incremental `/sync` refactor (ADR
[0003](./adr/0003-incremental-sync-upsert-merge.md), data flow in
[data-flow-sync.md](./data-flow-sync.md)). They are **for future exploration**, not scheduled
work. They complement — and do not re-list — the [2026-11-27 review](./architecture-review-2026-11-27.md);
where they touch one of its candidates that is now partly done, that is noted.

The through-line: the sync work turned **ingest** into a single typed translation seam
(`formatTask: SyncItem → Task`) and collapsed a repeated cascade into one helper
(`cascadeDeleteTask`). The same two moves are now obviously missing on the **read** side and in
the **Session-close** path. All line references are against the `feat/incremental-sync` tip.

### Status of the 2026-11-27 candidates (orientation)

- **Candidate 1 (split the god context)** — largely **done**. `TasksContext` is gone; lifecycle
  lives in `useActiveTask` / `useSession` / `useSync` (ADR 0001).
- **Candidate 2 (store consolidation)** — **partial**. `syncTasksFromApi` / `fetchAndFormatTasksFromApi`
  deleted; the duplicate `incompleteTasks` query-def is reconciled; but callers still reach through to
  TinyBase (`useRow`, `useResultTable`, table IDs) — see Candidate 2 below.
- **Candidate 3 (dead data layer)** — status unverified here; out of scope of the sync work.
- **Candidate 4 (timer module)** — still open; sharpened by Candidate 4 below.
- **Candidate 5 (auth seam)** — `saveAuthTokenAndResetSync` added one store-aware seam for the
  token reset, but the broader auth-state leak (`player.tsx` bypass, no refresh after save) is untouched.

## Candidates

### 1. Incremental `/sync` — Done (anchor)

Shipped on `feat/incremental-sync`: `pullChanges` seam, upsert-only merge with persisted
`syncToken`, full-sync reconcile-by-absence, read-time sort. See ADR 0003 and the data-flow doc.
Listed here only so the follow-ons have a reference point.

### 2. A read-side row→domain seam, mirroring `formatTask` — Strong

**Files:** `store/util/formatTask.ts` (the write-side mirror to copy), `store/hooks/queries/useTasks.tsx:49-50`,
`features/tasks/components/TaskTimer.tsx:38,72-73`, `features/tasks/hooks/useSession.ts:23-25,127-129`,
`features/tasks/hooks/useActiveTask.ts:15`.

**Problem:** Ingest has exactly one typed translation point — `formatTask(item: SyncItem): Task`.
The read side has no symmetric seam. Every consumer pulls a raw TinyBase row/cell/value and casts
it into a domain type:

- `resultTable[aId] as unknown as Pick<Task, "dueDate" | "priority">` (useTasks.tsx)
- `useRow(TASK_TABLE_ID, id) as Task`, `... as TaskExtra`, `useRow(SUB_SESSION_TABLE_ID, item) as SubSession` (TaskTimer.tsx)
- `store.getCell(TASK_EXTRA_TABLE_ID, id, "estimatedDuration") as number | undefined`, `useValue("activeSessionId") as string` (useSession.ts)

The `as` / `as unknown as` casts assert a shape the compiler never checks, so store-schema vs
domain-type drift stays silent — and that drift already exists (prior review: `Task.commentCount`,
`durationAmount`/`durationUnit`, `SubSession.distractionCount`).

**Solution:** Add read-side mappers that mirror `formatTask` — `rowToTask(row): Task`,
`rowToTaskExtra`, `rowToSession`, `rowToSubSession` — and have the query hooks
(`useSortedIncompleteTasks`, the `useActive*` family) return domain objects rather than raw result
rows. One parse per entity; consumers stop casting.

**Wins:**
- The `as` / `as unknown as` casts disappear from consumers (leverage).
- Row↔domain drift is caught in one place per entity, symmetric with the write seam (locality).
- Read hooks become unit-testable with plain row fixtures, no live store.
- Finishes the intent of 2026-11-27 Candidate 2 (callers import domain hooks, never touch TinyBase).

### 3. Collapse the "close the active Session" ritual — Strong (small)

**Files:** `features/tasks/hooks/useSession.ts` — `finishSession` (70-75), `cancel` (97-110),
`complete` (117-144).

**Problem:** "The Session is over" is open-coded in three partly-overlapping places. `cancel`
clears `activeSessionId` / `activeSubSessionId` / `isTimerPaused` (107-109). `complete` repeats
that clearing across a paused-vs-running branch (131-137) and via `finishSession`. `finishSession`
clears `activeSessionId` and then `finishSubSession`. Three store values must be reset together and
there are three slightly different code paths that do it — exactly the shape that produced bug 06 in
the prior review (a flag never reset).

**Solution:** Extract one private `closeActiveSession(outcome: "completed" | "cancelled")` that owns
finalizing the running sub-session and clearing the three `active*` values, and have `cancel` /
`complete` call it. This is the direct twin of the `cascadeDeleteTask` dedup just done in `useSync`.

**Wins:**
- One definition of "the Session ended"; the paused/running branch in `complete` collapses into it.
- Fewer ways to leave a dangling `active*` value out of sync (locality).
- `complete` shrinks to its real job: mark done + `remoteSource.closeTask` + close the session.

### 4. Lift the completion/breakdown flow out of the screen — Worth Exploring

**Files:** `features/tasks/components/TaskTimer.tsx` (188 lines), `features/tasks/components/Stopwatch.tsx`,
`features/tasks/utils/sumSessionsDurationMs.ts`, `store/hooks/queries/useActiveSessionsQuery.ts`.

**Problem:** `TaskTimer` is a screen-level component doing far more than render. It reads
`task` / `taskExtra` / sub-sessions, computes the elapsed `offset` in an `appState` effect
(with `console.log`s at 96/106/108 and the known accumulator/stale-offset bugs 02/04 from the prior
review), owns `handleCompleteTask` and `handleCancelSession`, and renders the sub-session
**breakdown** list inline (`SubSessionRow`). Completion and breakdown logic are entangled with
layout, and the offset math is untestable without mounting the component.

**Solution:** Extract a `useTimer(taskId)` deep module (offset/elapsed accumulation, sub-session
lifecycle, completion orchestration) — this is 2026-11-27 Candidate 4, now with a concrete call
site — and move the breakdown into a presentational `SessionBreakdown` component that takes rows
(or the domain objects from Candidate 2). `TaskTimer` becomes layout only.

**Wins:**
- The three timer bugs concentrate in one module, testable with fake timers and no store mock (locality).
- Completion orchestration sits next to the Session transitions it drives (pairs with Candidate 3).
- The breakdown becomes a pure component; `console.log`s leave the render path.

## Further observations ("etc.")

- **Query-id collision (latent bug).** `useActiveSessionsQuery(taskId)` and
  `useActiveSubSessionsQuery(sessionId)` both derive their id from `QUERY_ID.activeTaskSessions`
  with different suffixes (`_${taskId}` vs `_${sessionId}`). Since task and session ids are both
  `addRow`-generated, a collision is possible — this is what the currently-failing
  `store/hooks/queries/__tests__/useActiveSessionsQuery.test.tsx` ("each query keeps its own results
  when the IDs share a value") exercises. Namespace the two query families by distinct base ids.
- **`console.log` pollution persists** on the hot paths this work touched:
  `features/authentication/util/authenticatedFetch.ts` and `TaskTimer.tsx:96,106,108`. Carry-over
  from the prior review's "Console.log pollution" note.
- **Pre-existing red tests.** `features/tasks/utils/__tests__/formatTime.test.ts` (cross-day session
  formatting) and the query-collision test above fail on `main`'s lineage, independent of the sync
  work. Worth a dedicated pass before relying on a green `test:ci` gate.

## Suggested order

1. **Candidate 2** (read-side seam) — unblocks typed reads that Candidates 3 and 4 then build on.
2. **Candidate 3** (close-Session ritual) — small, isolated, immediately reduces session-state bugs.
3. **Candidate 4** (timer module) — larger; fixes three structural bugs and consumes Candidates 2–3.
4. **Query-id collision** — small fix that turns the red test green; can be done any time.
