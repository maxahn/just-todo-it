# Distraction Tracking & Session Summary

Status: ready-for-agent

## Problem Statement

During a focused work session the user has no way to record when they get distracted. After completing a task they are immediately redirected to the next task with no feedback on how the session went — no sense of whether distractions clustered at certain times, whether they beat their estimate, or how time was distributed across subtasks. The existing `SubtaskCompletionSummary` only covers broken-down tasks and is limited to a bottom sheet with per-subtask time and distraction counts; non-broken-down tasks get no summary at all.

## Solution

Add a floating distraction counter button to the timer screen and a full-screen session summary that appears after every completed session. The button lets the user tap once per distraction; each tap records a timestamped event and increments the running count. After completing a task (not cancelling), a dedicated summary screen shows the task name, estimate vs. actual comparison, total distraction count, a dot timeline of when distractions occurred (including dimmed pause regions), and — for broken-down tasks — a per-subtask breakdown. Dismissing the summary navigates to the current-task picker, preserving the existing momentum of the focus loop.

## User Stories

1. As a user working on a task, I want a floating distraction button on the timer screen so that I can record a distraction with a single tap without leaving the timer.
2. As a user, I want the distraction button to show an icon and a count badge (starting at 0) so that I can see how many distractions I've logged at a glance.
3. As a user, I want each tap on the distraction button to increment the count by 1 and record the current timestamp so that I have both a total and a timeline of when distractions happened.
4. As a user, I want the distraction button to remain visible and tappable while the timer is paused so that I can record a distraction that caused me to pause.
5. As a user, I want the distraction button to float in the bottom-right corner of the timer screen so that it is always reachable with one thumb tap without crowding the main controls.
6. As a user, I want to see a full-screen session summary after completing a task so that I can reflect on how the session went before moving on.
7. As a user, I want the session summary to show the task name as a heading so that I know which task the summary is for.
8. As a user, I want to see my estimated duration and actual duration side by side with a visual indicator (green if under estimate, red/rose if over) so that I can tell at a glance whether I beat my estimate.
9. As a user who did not set an estimate, I want the summary to show my actual time with a "No estimate set" note (instead of hiding the section) so that I still get value from seeing how long the session took.
10. As a user, I want to see the total distraction count on the summary screen so that I know how many times I was interrupted.
11. As a user, I want a dot timeline graph on the summary screen — a horizontal time axis from session start to session end with a dot at each distraction event — so that I can see when during the session I was distracted.
12. As a user, I want paused periods shown as dimmed/grayed regions on the dot timeline so that I can see the relationship between pauses and distractions (e.g., a distraction right before a pause).
13. As a user with a broken-down task, I want the session summary to include a per-subtask breakdown (subtask name, time spent, distractions) so that I see where the time went — the same information the old subtask summary showed, now in one unified screen.
14. As a user with a non-broken-down task, I want the session summary to show the same top-level sections (estimate vs. actual, distractions, timeline) without any subtask section so that every completed task gets a summary.
15. As a user, I want a "Done" button on the summary screen that navigates me to the current-task picker so that I can get back to work with one tap.
16. As a user, I want the session summary to appear only after completing a task (not after cancelling) so that abandoning a session does not force me through a summary.
17. As a user with a broken-down task, I want the new unified summary to replace the old `SubtaskCompletionSummary` bottom sheet so that I see one summary, not two.

## Implementation Decisions

### Distraction recording on `useSession`

Distraction recording is a session-scoped store mutation added to the existing `useSession` hook as a new public method `recordDistraction()`. It writes a row to the `distractions` table (with `sessionId` and `timestamp`) and increments `distractionCount` on the active sub-session row in `sub_sessions`. When the timer is paused (no active sub-session), it still records the distraction event in the `distractions` table (the timestamp is what the timeline needs) but skips the sub-session increment since there is no running sub-session. The hook also exposes a reactive `distractionCount` for the badge — the total across all sub-sessions of the active session's distractions table rows.

### Floating distraction button

A new presentational component rendered inside `TaskTimer`. Positioned with absolute/floating layout in the bottom-right corner. Shows a lucide icon (`Zap`) with a count badge. Taps call `useSession().recordDistraction()`. No undo/decrement — the interaction is intentionally minimal.

### Session summary as a routed full screen

A new Expo Router screen at `app/tabs/(tabs)/current-task/session-summary.tsx`, inside the existing current-task stack navigator. The completion flow navigates here with the session ID as a route param (captured before `complete()` clears `activeSessionId`). The summary screen reads the session's data from TinyBase using the passed ID.

### Completion flow changes

`TaskTimer`'s `completeTask` function currently sets `showSummary` state (for the bottom sheet) and calls `complete(id)`. The new flow instead captures the `activeSessionId`, calls `complete(id)`, then navigates to the session-summary route with `{ sessionId, taskId }` as params. The `showSummary` state and the `SubtaskCompletionSummary` bottom sheet Actionsheet in `TaskTimer` are removed — the unified summary screen replaces both paths (broken-down and non-broken-down).

The redirect guard at the bottom of `TaskTimer` (`if (!activeSessionId || !activeTaskId) ...`) must still be suppressed during the "add another subtask?" prompt, but no longer for `showSummary` — navigation to the summary route handles that.

### `summarizeSession` pure utility

A new pure function in `features/tasks/utils/summarizeSession.ts`. Input shape:

```typescript
type SummarizeSessionInput = {
  subSessions: { start: string; end?: string }[];
  distractions: { timestamp: string }[];
  estimatedDuration?: number; // minutes, from the session's snapshot
  subtasks?: Subtask[];
  sessions?: SummarySession[]; // for per-subtask attribution
};

type SessionSummary = {
  totalTimeMs: number;
  estimatedDurationMs?: number;
  metEstimate: boolean | null; // null when no estimate
  totalDistractions: number;
  timeline: {
    sessionStartMs: number; // epoch ms, earliest sub-session start
    sessionEndMs: number;   // epoch ms, latest sub-session end (or now)
    events: { offsetMs: number }[]; // each distraction's offset from sessionStart
    pauses: { startOffsetMs: number; endOffsetMs: number }[]; // gaps between sub-sessions
  };
  breakdown?: BreakdownSummary; // from summarizeSubtasks, when subtasks present
};
```

Delegates to `summarizeSubtasks` for the breakdown section when subtasks are provided. The timeline computation stitches sub-sessions into a wall-clock span, identifies pause gaps, and normalizes distraction timestamps to offsets from session start.

### Dot timeline component

A new presentational component using `react-native-svg` (already a dependency via `TimerDial`). Renders a horizontal axis (session start → end), dots at each distraction offset, and dimmed rectangles for pause regions. No external charting library needed — the data is simple enough for direct SVG.

### Summary screen layout

Top to bottom: task name heading → estimate vs. actual card → distraction count → dot timeline → per-subtask breakdown (conditional) → "Done" button. Uses existing gluestack-ui primitives (`Card`, `Heading`, `Text`, `HStack`, `VStack`, `Button`) and the app's `ScreenWrapper`.

## Testing Decisions

Good tests for this feature test external behavior through the two identified seams, not implementation details like component state or store internals. They assert on the public return values of hooks and pure functions given known inputs.

### Seam 1: `summarizeSession` pure utility (new)

Primary test surface. Same pattern as `summarizeSubtasks.test.ts` — plain inputs, structured output, no store or React involved.

Test cases:
- Session with no distractions and no estimate → returns zero distractions, `metEstimate: null`, empty events array
- Session with distractions → correct count and correctly computed offsets on the timeline
- Session with an estimate that was beaten → `metEstimate: true`, correct `totalTimeMs` and `estimatedDurationMs`
- Session with an estimate that was exceeded → `metEstimate: false`
- Session with pauses → pause regions computed from gaps between sub-sessions
- Distraction during a pause → still appears on the timeline at its wall-clock offset
- Session with subtasks → delegates to `summarizeSubtasks` and includes the breakdown

Prior art: `features/tasks/utils/__tests__/summarizeSubtasks.test.ts`

### Seam 2: `useSession.recordDistraction()` (existing hook, extended)

Tested with `renderHook` + `testStoreWrapper`, same as the existing `useSession.test.tsx` tests.

Test cases:
- Recording a distraction creates a row in the `distractions` table with the correct `sessionId` and a timestamp
- Recording a distraction increments `distractionCount` on the active sub-session
- Recording a distraction while paused (no active sub-session) still creates a `distractions` row but does not throw
- Multiple distractions increment the count correctly

Prior art: `features/tasks/hooks/__tests__/useSession.test.tsx`

## Out of Scope

- **Revisiting past session summaries**: the data persists in the store, but no UI for browsing historical summaries is built in this spec. That is a separate feature.
- **Undo/decrement on the distraction button**: deliberately excluded for simplicity.
- **Summary after cancellation**: only completed sessions get a summary.
- **Charting libraries**: the dot timeline is built with `react-native-svg` directly, not an external charting library.
- **Changes to the dashboard or Today screen**: the dashboard's completed-today section is unaffected.
- **Distraction categories or notes**: each distraction is a bare timestamp event, no metadata.

## Further Notes

- The `distractions` table and `sub_sessions.distractionCount` column already exist in the TinyBase schema but are currently never written to. This feature activates them.
- The existing `SubtaskCompletionSummary` component and `summarizeSubtasks` utility are not deleted — `summarizeSubtasks` is reused by the new `summarizeSession` utility. The `SubtaskCompletionSummary` React component becomes unused once `TaskTimer` stops rendering it and can be removed.
- The "add another subtask?" dialog in `TaskTimer` remains unchanged — the only change to that flow is that declining it now navigates to the summary screen instead of opening a bottom sheet.
- The session summary route needs the completed session's ID. Since `complete()` clears `activeSessionId` synchronously, the `TaskTimer` captures the ID in a local variable before calling `complete()` and passes it as a route param via `router.push`.
