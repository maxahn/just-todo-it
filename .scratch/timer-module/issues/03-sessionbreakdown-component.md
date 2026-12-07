Status: ready-for-agent

# Presentational `SessionBreakdown` component

Spec §"New component: `SessionBreakdown`".

## What

Move the inline Sub-Session breakdown out of `TaskTimer` into a pure
presentational component that receives its rows as props.

## Where

- New `features/tasks/components/SessionBreakdown.tsx`, absorbing the current
  inline Sessions list and the per-row rendering (`SubSessionRow`).
- Props: the breakdown rows as domain `SubSession` objects (or ids + a lookup) —
  no store reads, no `console.log`, formatting only.
- Keeps the existing visual output: collapsible Sessions list, per-row duration
  and formatted start/end, inverted/animated list behaviour.

## Acceptance criteria

- Component holds no TinyBase reads and no logging.
- Renders the same segments with the same durations and times as the current
  inline breakdown.
- Takes everything it needs via props.

## Notes

Can be built in parallel with `02`; `TaskTimer` wires it in `04`. A render test
with fixture rows is optional and lower priority than the `01`/`02` tests.
