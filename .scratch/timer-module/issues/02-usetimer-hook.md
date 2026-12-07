Status: ready-for-agent
Blocked by: 01

# `useTimer(taskId)` deep module

Spec §"New module: `useTimer(taskId)`". Owns the timer's real work; orchestrates
the Session transitions it drives.

## What

Extract a `useTimer(taskId)` hook that owns offset/elapsed computation, the
app-state resync, and completion/cancel orchestration, returning what the screen
renders.

## Where

- New `features/tasks/hooks/useTimer.ts`:
  - Reads the active Session's Sub-Sessions (through the read-mappers, as domain
    `SubSession`s) and computes the offset via `01`'s `computeTimerOffset`.
  - App-state effect: on return to `active`, recompute the offset from current
    Sub-Sessions (correct on the first foreground frame — see `01`).
  - Moves `handleCompleteTask` (guard task id, call `useSession().complete`,
    surface failure) and `handleCancelSession` (call `useSession().cancel`) here.
  - Returns: offset/elapsed value, pause state + `togglePause`, complete/cancel
    handlers, `isCompleting`, and the breakdown rows (domain `SubSession`s).

## Acceptance criteria

- `useTimer` compiles and exposes the values above; no `console.log`.
- Completion routes through `useSession().complete` (and thus the Remote Source
  `closeTask`); cancel routes through `useSession().cancel`.
- Hook-seam tests drive `useTimer` over the in-memory harness
  (`createTestStore()` / `testStoreWrapper`, Remote Source mocked — as in the
  Session-hook tests): completing calls through to `complete`/`closeTask`; the
  exposed offset reflects the store's Sub-Sessions.
- Reuses the existing harness; does not rebuild it.

## Notes

If the read-mappers effort has not merged, `useTimer` may read rows directly as
an interim step, but the intent is domain objects. Consumes whichever
active-sub-session query hook is correct; if the query-id collision is fixed
first, it simply consumes the namespaced id.
