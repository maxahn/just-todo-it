Status: ready-for-agent

# Lift the completion/breakdown flow out of the timer screen

## Problem Statement

`TaskTimer` is a screen-level component doing far more than render. It reads the Active Task, its local metadata, and the Session's Sub-Sessions; it computes the elapsed-time `offset` inside an app-state effect (with `console.log`s left in the render path); it owns the complete-task and cancel-session handlers; and it renders the Sub-Session **breakdown** list inline. Completion orchestration, timer/offset math, and layout are tangled in one component.

Two consequences follow. First, the offset math — the accumulation of prior Sub-Session durations that the countdown resets to when the app returns to the foreground — can only be exercised by mounting the whole component, so the known timer bugs (an accumulator that mis-sums, and a stale offset on resume) have no isolated place to be caught. Second, completion lives far from the Session transitions it drives, so the completion path and the Session's `complete` transition have to be understood in two places. The leftover `console.log`s run on every render and background/foreground transition.

## Solution

Extract a `useTimer(taskId)` deep module that owns the timer's real work — offset/elapsed accumulation across Sub-Sessions, the app-state resync, and completion orchestration — and pull the Sub-Session breakdown into a presentational `SessionBreakdown` component that takes rows (or the domain objects from the read-side mappers). `TaskTimer` becomes layout only: it calls `useTimer`, passes values to `Stopwatch` and `SessionBreakdown`, and wires buttons to the handlers the hook exposes.

The offset accumulation is additionally expressed as a pure function so the summing rule can be tested directly with constructed Sub-Sessions and fake timers, with no component and no store. The `console.log`s leave the render/effect path. User-visible timer behavior is preserved — same countdown, same breakdown, same complete/cancel buttons — except that the two offset bugs are fixed as part of concentrating the math in one testable place.

## User Stories

1. As a user, I want the countdown to start from my estimate minus the time already spent in prior Sub-Sessions, so that resuming a task shows the correct remaining time.
2. As a user, I want returning to the app from the background to re-sync the countdown to the true elapsed time, so that a backgrounded timer is not wrong.
3. As a user, I want the elapsed-time accumulation to be correct across multiple pause/resume Sub-Sessions, so that the remaining time reflects all my work (fixes the known accumulator bug).
4. As a user, I want the offset to be correct immediately on resume rather than lagging by one cycle, so that the timer does not briefly show a stale value (fixes the known stale-offset bug).
5. As a user, I want the complete and cancel buttons on the timer screen to behave exactly as before, so that finishing or abandoning a task is unchanged.
6. As a user, I want the Sub-Session breakdown list to show the same segments with the same durations and times as before, so that my session history reads identically.
7. As a maintainer, I want all timer/offset math in one module, so that the timer bugs are localized and fixable in one place.
8. As a maintainer, I want the offset accumulation expressed as a pure function, so that I can test the summing rule with constructed inputs and fake timers, without a store or a mounted component.
9. As a maintainer, I want completion orchestration to sit in the timer module next to the Session transitions it drives, so that the completion path is understood in one place.
10. As a maintainer, I want the breakdown to be a pure presentational component that takes its rows as input, so that it can be rendered in isolation and carries no store reads or logging.
11. As a maintainer, I want `TaskTimer` reduced to layout — hook in, components out — so that the screen has no business logic.
12. As a maintainer, I want the `console.log`s removed from the timer render and effect paths, so that the hot path is clean.
13. As a future agent, I want `useTimer` driven over the existing in-memory store harness, so that I can characterize timer behavior without mounting the screen.

## Implementation Decisions

### New module: `useTimer(taskId)` (the primary seam)

Extract a `useTimer(taskId)` hook in the tasks feature that owns:

- Reading the Active Task's Sub-Sessions for the active Session and computing the elapsed `offset` (negative accumulated prior duration) fed to `Stopwatch`.
- The app-state resync effect: when the app returns to `active`, recompute the offset from the current Sub-Sessions.
- Completion orchestration: the current `handleCompleteTask` (guard on a present task id, call the Session module's `complete`, surface failures) and `handleCancelSession` move here, delegating the actual transitions to `useSession`.

The hook returns what the screen needs to render: the offset/elapsed value, pause state and toggle, the complete/cancel handlers, completion-in-flight state, and the breakdown rows. It reads Sub-Sessions through the read-side mappers (#2) so it works in domain `SubSession` objects, not cast rows.

### Pure offset function (the highest, cheapest seam)

Pull the offset accumulation out of the effect into a pure function over Sub-Sessions (domain objects) and a reference "now", returning the elapsed total the countdown resets to. The existing duration-summing utility is the model and may be the basis; the fix for the accumulator and stale-offset bugs lands here. `useTimer` calls this pure function; the function is unit-tested directly with fake timers.

### Bug fixes folded in

The two known timer bugs (mis-summing accumulator; offset stale by one cycle on resume) are fixed as part of concentrating the math. They are in scope here because the extraction is what makes them testable; the fix and its test land together. The app-state resync must produce the correct offset on the first foreground frame, not one cycle late.

### New component: `SessionBreakdown` (presentational)

Move the inline breakdown (the Sessions list and its per-row rendering, currently `SubSessionRow`) into a `SessionBreakdown` component that receives its rows as props (domain `SubSession` objects or the ids + a lookup) and renders them. It holds no store reads and no logging — formatting only. `TaskTimer` passes it the rows from `useTimer`.

### `TaskTimer` becomes layout only

After the extraction `TaskTimer` calls `useTimer(id)`, renders `Stopwatch` with the hook's offset/pause props, renders the complete/cancel buttons wired to the hook's handlers, and renders `SessionBreakdown` with the hook's rows. No effects, no math, no `console.log`.

### Logging removed

Remove the `console.log` calls on the timer render and effect paths (and the paired one in `Stopwatch`'s effect), per the review's console-pollution note.

### Relationship to #2 and #3

This builds on the read-side mappers (#2) for typed Sub-Session reads and sits next to the Session module whose `complete` / `cancel` (and the `closeActiveSession` dedup from #3) it orchestrates. If #2 is not yet merged, `useTimer` may read rows directly as an interim step, but the intent is domain objects.

## Testing Decisions

- **What a good test is here:** one that asserts external behavior — given a set of Sub-Sessions and a clock, the elapsed offset is correct; given a sequence of transitions, the timer hook exposes the right values and calls `complete` / `cancel`. Never assert effect internals or render output of layout.
- **Highest seam — the pure offset function:** test it directly with constructed Sub-Session arrays and fake timers (open-ended last segment, multiple completed segments, zero segments, a segment spanning a background interval). This is where the accumulator and stale-offset bug fixes are pinned. Jest fake timers; no store, no component.
- **Hook seam — `useTimer(taskId)`:** drive it over the existing in-memory store harness (`createTestStore()` / `testStoreWrapper`) with the Remote Source mocked, the same way the Session hook is tested in the close-active-session effort. Assert that completing calls through to the Session `complete` (and thus `closeTask`) and that the exposed offset reflects the store's Sub-Sessions. Reuse, do not rebuild, the harness.
- **`SessionBreakdown`:** as a pure presentational component it can be rendered with fixture rows and asserted on its output; a render test is optional and lower priority than the offset-function and hook tests.
- **Prior art:** `features/tasks/utils/__tests__/sumSessionsDurationMs.test.ts` is the template for the pure offset function (constructed Sub-Sessions, floored durations, open-ended end). `features/tasks/hooks/__tests__/useSync.test.tsx` is the template for driving the hook over the in-memory store with a mocked Remote Source. Existing `bugs.test.ts` files under `current-task` and `tasks/components` are where the two timer bugs may already have red/characterization cases to fold in.

## Out of Scope

- Changing the countdown UI or `Stopwatch`'s rendering beyond removing its stray `console.log` and receiving a correct offset.
- Recording distraction counts or any new Sub-Session data.
- The query-id collision between the active-sessions and active-sub-sessions query families (tracked separately as an "etc." observation); `useTimer` should consume whichever query hook is correct, and if the collision is fixed first it simply consumes the namespaced id.
- Any change to the Session lifecycle transitions themselves (owned by #3); `useTimer` orchestrates them, it does not redefine them.

## Further Notes

- This spec implements Candidate 4 of the 2026-12-06 architecture review and is the concrete call site for Candidate 4 of the 2026-11-27 review (the timer module).
- Recommended order places it last of the three: it consumes the typed reads from #2 and the Session-hook harness and `closeActiveSession` dedup from #3.
- The three timer bugs the review attributes to this area (the accumulator, the stale offset, and the background-pause resync) concentrate in the pure offset function and the app-state effect once extracted — which is the point of the extraction: make them testable, then fix them.
