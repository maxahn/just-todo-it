Status: ready-for-agent

# Collapse the "close the active Session" ritual

## Problem Statement

"The Session is over" is open-coded in three partly-overlapping places inside the Session module. Cancelling clears `activeSessionId`, `activeSubSessionId`, and `isTimerPaused`. Completing repeats that clearing across a paused-vs-running branch and, in the running branch, routes through a separate `finishSession` helper that clears `activeSessionId` and then finishes the running Sub-Session. So three store values must always be reset together, and there are three slightly different code paths that reset them — with the paused branch of completion clearing only two of the three and skipping the Sub-Session finish on purpose.

This is exactly the shape that produced a prior session-state bug: a flag that one path resets and another forgets. Every new terminal path (or edit to an existing one) has to re-remember the full set of `active*` values to clear and whether a running Sub-Session needs finishing. There is no single definition of "the Session ended," so the invariant lives in the author's head.

## Solution

Extract one private transition, `closeActiveSession(outcome)`, that owns the end-of-Session invariant: finalize the running Sub-Session if there is one, and clear the three `active*` store values (`activeSessionId`, `activeSubSessionId`, `isTimerPaused`) together, once. `cancel` and `complete` both call it; the paused-vs-running difference becomes an internal detail of the one helper (it finishes a running Sub-Session only when one exists) rather than a branch duplicated across callers. This is the direct twin of the `cascadeDeleteTask` dedup done in the sync work — one helper that owns a multi-step invariant.

Behavior is preserved exactly: cancel still preserves completed Sub-Sessions and discards the incomplete one; complete still marks the task done, snapshots the estimate on the Session, closes the task in the Remote Source, and leaves the same store state as before. The only change is that the clearing/finishing logic has one home.

## User Stories

1. As a user, I want cancelling a Session to clear the active Session, active Sub-Session, and pause state exactly as before, so that returning to the task view behaves identically.
2. As a user, I want cancelling to still preserve completed Sub-Sessions and discard only the incomplete one, so that my recorded work segments survive a cancel.
3. As a user, I want completing a running Session to finish the open Sub-Session and clear all session state, so that completion behaves as before.
4. As a user, I want completing a paused Session to clear session state cleanly without trying to finish a Sub-Session that is not running, so that the existing paused-completion behavior is preserved and never crashes.
5. As a user, I want the estimate snapshot and Remote Source close on completion to happen exactly as before, so that completion still records history and syncs to Todoist.
6. As a maintainer, I want one private transition that defines "the Session ended," so that the three `active*` values are always reset together in one place.
7. As a maintainer, I want the paused-vs-running distinction to live inside that one transition rather than being duplicated across `cancel` and `complete`, so that a new terminal path cannot forget a value.
8. As a maintainer, I want `complete` to read as its real job — mark done, snapshot estimate, close in the Remote Source, close the Session — with the clearing delegated, so that the terminal transition is legible.
9. As a maintainer, I want the close-Session invariant covered by tests at the Session hook seam, so that a future edit that drops one of the `active*` resets fails a test.
10. As a future agent, I want the Session hook's public transitions driven over the existing in-memory store harness, so that I can characterize lifecycle behavior without mounting a screen.

## Implementation Decisions

### New private transition: `closeActiveSession(outcome)`

Add a private helper in the Session module, `closeActiveSession(outcome: "completed" | "cancelled")`, that owns the end-of-Session invariant:

- If a Sub-Session is currently running (there is an `activeSubSessionId`), finish it (stamp its `end`); if the timer is paused there is no running Sub-Session to finish, so it skips that step.
- Clear `activeSessionId`, `activeSubSessionId`, and `isTimerPaused` together.

The `outcome` argument lets the single helper carry the small differences the two callers need (e.g. which timestamp the Session row already recorded) without the callers re-implementing the clearing. It stays private — it is not added to the public interface. The public transitions remain exactly `start`, `togglePause`, `cancel`, `complete` (per ADR 0001 and the lifecycle-module spec).

### `cancel` after the extraction

`cancel` keeps its own responsibility — decide whether to delete the Session row (no completed Sub-Sessions) or stamp `cancelledAt` (some completed) via the existing incomplete-Sub-Session cleanup — then calls `closeActiveSession("cancelled")` for the shared clearing. The three-value clear that is currently inline in `cancel` is removed in favor of the call.

### `complete` after the extraction

`complete` keeps marking the task completed, snapshotting `estimatedDuration` onto the Session row, stamping `completedAt`, and awaiting the Remote Source close. The paused-vs-running branch that currently clears values two different ways collapses into a single `closeActiveSession("completed")` call. The existing `isCompleting` flag handling is unchanged.

### The existing `finishSession` helper

`finishSession` (clear active-session id + finish the running Sub-Session) is subsumed by `closeActiveSession`. Fold it in and remove it, so there is exactly one close path rather than two overlapping private helpers.

### No schema or interface change

No store values, tables, or public hook members change. This is a within-module dedup.

## Testing Decisions

Per the agreed scope, this spec **brings the Session hook under test at the hook seam**, extending the in-memory store harness that already exists (`test-utils/testStore`) and the Remote-Source mocking pattern already used for the Sync hook. This is the first lifecycle-hook (Session) test in the repo, but it reuses proven infrastructure rather than inventing it.

- **Harness (the seam):** the existing `createTestStore()` / `testStoreWrapper()` (an in-memory TinyBase store built from the app's real schemas, no persistence) plus a mocked Remote Source implementing the `TaskRemoteSource` interface (`pullChanges`, `closeTask`), driven through `renderHook` — exactly the setup `useSync.test.tsx` uses. The Session hook is driven through its public transitions; assertions are on observable store state and on `closeTask`. If the Session hook needs the `isCompleting` async flow or the incomplete-Sub-Session cleanup, those are exercised through the public transitions, not stubbed.
- **What a good test is here:** one that drives `start` → … → `cancel` / `complete` and asserts the resulting store state (the three `active*` values, the Session row's `cancelledAt` / `completedAt` / `estimatedDuration`, Sub-Session `end` stamps, Sub-Session preservation/deletion) and that `closeTask` was called with the right id. It must never assert the private `closeActiveSession` helper directly or its internal call order — only externally observable results.
- **Scenarios to cover:**
  1. Cancel with no completed Sub-Sessions → Session row deleted, all three `active*` cleared.
  2. Cancel with a completed Sub-Session present → incomplete one discarded, completed one kept, Session stamped `cancelledAt`, all three `active*` cleared.
  3. Complete while running → running Sub-Session finished, Session stamped `completedAt` + estimate snapshot, task `isCompleted`, `closeTask` called, all three `active*` cleared.
  4. Complete while paused → no Sub-Session finish attempted (no crash), Session + task updated, `closeTask` called, all three `active*` cleared.
- **Prior art:** `features/tasks/hooks/__tests__/useSync.test.tsx` is the direct template — it mocks `@/features/tasks/remote`, builds a store with `createTestStore()`, and drives the hook via `renderHook` + `testStoreWrapper` inside `act`. `store/hooks/queries/__tests__/useTasks.test.tsx` shows the query-hook render setup. Pure-utility tests (`sumSessionsDurationMs`, `sortTasks`) remain the model for constructed-input assertions.

## Out of Scope

- The read-side domain mappers (#2) and the timer-module extraction (#4), though this harness is explicitly built to be reused by #4.
- Any change to cancellation or completion behavior — this is behavior-preserving.
- Promoting `closeActiveSession` to the public interface.
- The known query-id collision between the active-sessions and active-sub-sessions query families (tracked separately).

## Further Notes

- This spec implements Candidate 3 of the 2026-12-06 architecture review. It is the structural twin of the `cascadeDeleteTask` dedup shipped in the incremental-sync work.
- Recommended order places it after the read-side mappers (#2) and before the timer module (#4); the Session-hook test it establishes is the seam #4 then reuses for `useTimer`.
- The lifecycle-module spec named the Session/Active-Task/Sync hooks over an in-memory store with a fake Remote Source as the deferred lifecycle seam. The in-memory store half (`test-utils/testStore`) already shipped with the sync work and is in use by `useSync.test.tsx`; this spec is where the Session hook first gets driven through it.
