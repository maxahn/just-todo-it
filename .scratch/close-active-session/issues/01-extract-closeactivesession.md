Status: ready-for-agent

# Extract `closeActiveSession(outcome)` in the Session module

Spec §"New private transition" and §"`cancel` / `complete` after the extraction".
Behaviour-preserving dedup; the twin of `cascadeDeleteTask`.

## What

Introduce one private transition that owns the end-of-Session invariant, and
route `cancel` and `complete` through it.

## Where

- `features/tasks/hooks/useSession.ts`:
  - Add private `closeActiveSession(outcome: "completed" | "cancelled")`:
    - If a Sub-Session is running (`activeSubSessionId` present), finish it
      (stamp `end`); if paused, skip that step (no running Sub-Session).
    - Clear `activeSessionId`, `activeSubSessionId`, `isTimerPaused` together.
  - `cancel`: keep the decision to delete the Session row vs stamp `cancelledAt`
    (via the existing incomplete-Sub-Session cleanup), then call
    `closeActiveSession("cancelled")`. Remove the inline three-value clear.
  - `complete`: keep marking the task completed, snapshotting `estimatedDuration`
    + `completedAt` on the Session row, and awaiting the Remote Source close;
    collapse the paused-vs-running clearing branch into a single
    `closeActiveSession("completed")` call. Leave `isCompleting` handling as is.
  - Fold the existing `finishSession` helper into `closeActiveSession` and remove
    it, so there is exactly one close path.

## Acceptance criteria

- `closeActiveSession` is the only place the three `active*` values are cleared.
- Public interface unchanged: exactly `start`, `togglePause`, `cancel`,
  `complete` (ADR 0001); `closeActiveSession` is private.
- Cancel still preserves completed Sub-Sessions and discards the incomplete one.
- Complete-while-paused finishes cleanly without attempting to finish a
  non-running Sub-Session (no crash); complete-while-running finishes the open
  Sub-Session. Both leave the same store state as before.
- No store value, table, or schema change.

## Notes

Lift behaviour verbatim — this is a move/dedup, not a redesign. Tests land in
`02`.
