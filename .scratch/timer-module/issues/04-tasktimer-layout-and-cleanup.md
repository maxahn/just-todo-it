Status: ready-for-agent
Blocked by: 02, 03

# Reduce `TaskTimer` to layout; remove logging

Spec §"`TaskTimer` becomes layout only" and §"Logging removed".

## What

Rewire `TaskTimer` to call `useTimer` and render `Stopwatch` + `SessionBreakdown`,
with no business logic, and strip the stray `console.log`s.

## Where

- `features/tasks/components/TaskTimer.tsx`:
  - Call `useTimer(id)`; pass its offset/pause props to `Stopwatch`, its
    complete/cancel handlers to the buttons, and its rows to `SessionBreakdown`.
  - Remove the app-state effect, the offset `useState`, the inline handlers, and
    the inline breakdown (now owned by `useTimer` / `SessionBreakdown`).
  - Keep the active-Session/active-Task redirect guard.
- `features/tasks/components/Stopwatch.tsx`: remove the `console.log` in its
  effect (per the console-pollution note).

## Acceptance criteria

- `TaskTimer` contains no effects, no timer math, and no `console.log`.
- No `console.log` on the timer render/effect paths or in `Stopwatch`'s effect.
- User-visible timer behaviour is preserved: same countdown, same breakdown, same
  complete/cancel buttons (verify by typecheck, lint, green tests, and a manual
  smoke: start → pause/resume → complete, and start → cancel).

## Notes

Behaviour-preserving aside from the offset bug fixes landed in `01`. Does not
change the Session transitions themselves (owned by the close-active-session
effort); `useTimer` orchestrates them.
