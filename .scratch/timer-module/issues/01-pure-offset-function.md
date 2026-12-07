Status: ready-for-agent

# Pure offset/elapsed function (+ bug fixes)

Spec §"Pure offset function" and §"Bug fixes folded in". The highest, cheapest
seam — and where the two timer bugs get pinned.

## What

Extract the elapsed-offset accumulation out of the `TaskTimer` app-state effect
into a pure function over Sub-Sessions and a reference "now", and fix the
accumulator and stale-offset bugs there.

## Where

- New pure function in `features/tasks/utils/` (model: `sumSessionsDurationMs`),
  e.g. `computeTimerOffset(subSessions, now): number` returning the elapsed total
  the countdown resets to (the negative offset fed to `Stopwatch`).
- Operates on domain `SubSession` objects (from the read-mappers effort) — an
  open-ended last segment uses `now` as its end.

## Bugs to fix (in scope here)

- Accumulator that mis-sums across multiple completed Sub-Sessions.
- Offset stale by one cycle on resume / first foreground frame — the function
  must yield the correct value for the current store state when called, so the
  effect can set it synchronously rather than one cycle late.

## Acceptance criteria

- Pure function, no store/hooks/component, no `console.log`.
- Unit tests with Jest fake timers cover: zero segments; one open-ended segment;
  multiple completed segments; a segment spanning a background interval.
- The accumulator and stale-offset cases have explicit regression tests.

## Notes

Template: `features/tasks/utils/__tests__/sumSessionsDurationMs.test.ts`. Check
the existing `current-task` / `tasks/components` `bugs.test.ts` files for red or
characterization cases to fold in rather than duplicate.
