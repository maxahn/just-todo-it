# Task breakdown into subtasks — spec

Status: ready-for-agent

## Problem Statement

When a task takes longer than expected, the user's only options are to push through, cancel, or complete it as-is. There's no way to decompose the work mid-session — to acknowledge "this is actually three things" and track progress through each piece. The user loses visibility into where the time went, and the timer's overtime indicator becomes noise rather than a useful signal.

## Solution

Let the user **break a task down into subtasks** — local-only children stored in TinyBase. Breakdown can happen mid-session (auto-prompted when the timer crosses the estimate, or manually from the overflow menu) or proactively from the task detail view before starting. The active session continues uninterrupted and is re-attributed to the first subtask. As the user completes each subtask, the session ends and a new one starts on the next subtask automatically. A per-subtask completion summary shows where the time went.

## User Stories

1. As a user whose task is going overtime, I want to be prompted to break it down into subtasks, so that I can restructure my work without abandoning progress.
2. As a user who dismisses the overtime breakdown prompt, I want to access the breakdown action from the overflow menu, so that I can still break down later without being re-prompted.
3. As a user, I want to break down a task before starting it from the task detail view, so that I can plan the work up front.
4. As a user, I want to break down an unestimated task manually (no auto-prompt), so that breakdown is available even without an overtime trigger.
5. As a user initiating a breakdown mid-session, I want a bottom sheet to appear over the timer, so that the timer stays visible and the action feels lightweight.
6. As a user, I want the first subtask pre-created with a placeholder name ("Part 1"), so that my prior work has somewhere to land immediately.
7. As a user, I want to rename the placeholder subtask and add at least one more (minimum 2 total), so that the breakdown is meaningful.
8. As a user, I want the session that was active at breakdown time to continue uninterrupted and be attributed to the first subtask, so that I don't lose elapsed time or break my flow.
9. As a user, I want to optionally set an estimated duration on each subtask, so that I can get overtime feedback per subtask if I choose.
10. As a user working on a subtask, I want to see the subtask's elapsed time prominently and the parent task's total time as a secondary display, so that I have context at both levels.
11. As a user, I want a subtle visual indicator (color change) when a subtask with an estimate goes overtime, so that I notice without being prompted to break down further.
12. As a user who completes a subtask, I want the timer to instantly advance to the next subtask (reset to 0:00, new session starts), so that my flow continues with minimal interruption.
13. As a user, I want to tap a different subtask from the list to switch to it instead of following the auto-advance order, so that I can adapt when priorities shift.
14. As a user who completes the last subtask, I want to be asked "Add another subtask?" before the parent task is completed, so that I can extend the breakdown if needed.
15. As a user, I want to complete the parent task directly with a confirmation when incomplete subtasks remain, so that I can finish early when remaining subtasks are unnecessary.
16. As a user, I want to add new subtasks at any time during the flow (not just at initial breakdown or at the end), so that I can respond to discoveries as I work.
17. As a user, I want to delete a subtask that I haven't started yet, so that I can clean up mistakes or changed plans.
18. As a user who cancels mid-subtask, I want subtask progress preserved so I can resume later, so that "stop working" doesn't mean "lose my breakdown."
19. As a user who returns to a previously broken-down task, I want the breakdown and subtask progress still there, so that my planning survives across sessions.
20. As a user who completes a broken-down recurring task, I want the next occurrence to start fresh (no breakdown carried over), so that each occurrence can be approached differently.
21. As a user viewing the today task list, I want broken-down tasks to show a progress indicator (e.g., "2/4"), so that I can see status at a glance without entering the task.
22. As a user who finishes all subtasks, I want a summary showing each subtask's name, time, and distractions plus a parent total, so that I can see where the time went.
23. As a user who starts a pre-broken-down task, I want the session to auto-start on the first incomplete subtask, so that I don't have to pick manually.
24. As a user, I want distractions logged during a subtask to be attributed to that subtask's session, so that per-subtask stats are accurate.

## Implementation Decisions

- **Subtasks are local-only.** A new `subtasks` TinyBase table with fields: `id`, `parentTaskId`, `title`, `order`, `estimatedDuration` (optional), `isCompleted`. Subtasks are not synced to Todoist and are distinct from Todoist's native sub-tasks via `parentId` (ADR 0005). They do not carry over to recurring task occurrences.
- **Sessions gain a `subtaskId`.** A nullable `subtaskId` column on the `sessions` table attributes a session to a specific subtask. Pre-breakdown sessions have no `subtaskId`; at breakdown time, the active session's `subtaskId` is set to the first subtask's ID (re-attribution, no new session created).
- **Breakdowns are permanent.** Once created, a breakdown cannot be collapsed. The parent task can still be completed directly (with confirmation), which completes all remaining subtasks.
- **Minimum 2 subtasks.** The breakdown bottom sheet enforces at least 2 subtasks before confirming. The first is pre-populated with the placeholder title "Part 1".
- **Two new hooks, one modified hook.**
  - `useBreakdown` (new) — the primary logic seam. Manages subtask CRUD: `createBreakdown(taskId, subtasks[])` inserts rows and re-attributes the active session; `addSubtask(taskId, title)`, `removeSubtask(id)`, `getSubtasks(taskId)`. Also exposes `completeSubtask(subtaskId)` which ends the current session, marks the subtask completed, and starts a new session on the next incomplete subtask (or prompts "add another?" if it was the last).
  - `useBreakdownPrompt` (new) — presentation logic for the overtime auto-prompt. Watches elapsed time vs. estimate on the active task; fires once when overtime is crossed; tracks dismissed state so it doesn't re-fire.
  - `useSession` (modified) — `start` gains an optional `subtaskId` parameter, threaded into the session row on creation. No other changes to its interface; the breakdown hook orchestrates the higher-level flow by calling `useSession` primitives.
- **Timer display.** `TaskTimer` renders two timers when a subtask is active: the subtask elapsed time (prominent, with its own optional estimate ring) and the parent total (secondary, smaller text). Subtask overtime uses a subtle color change only — no breakdown prompt for subtasks (no nesting).
- **Subtask list in timer view.** Below the timer, a scrollable list of subtasks with completion state. Tapping an incomplete subtask switches to it (ends current session, starts new one on the tapped subtask). An "Add subtask" button is always visible at the bottom of the list.
- **Breakdown entry points.** (1) Auto-prompted bottom sheet when overtime is detected (dismissible). (2) Overflow menu item on the timer screen ("Break down task"). (3) Task detail view action ("Break down into subtasks"). All three open the same bottom sheet.
- **Cancel preserves subtask progress.** Cancelling during subtask work stops the current session (same cancel semantics as today) but does not delete subtask rows or their completed sessions. The user can resume from the task list; starting again picks up from the first incomplete subtask.
- **Parent completion.** Completing the parent directly while incomplete subtasks exist shows a confirmation dialog. On confirm, all incomplete subtasks are marked completed and the parent is completed normally (closed in Todoist).
- **Task list indicator.** Broken-down tasks in the today list show a chip like "2/4" next to the task title, computed from completed vs. total subtask count.

## Testing Decisions

Good tests assert external behavior at a seam, not implementation details. This repo tests at hook/util seams with `createTestStore()` + `testStoreWrapper()` and has no component-test harness; UI is verified by running the app. We keep that shape.

- **`useBreakdown` (hook seam, new — primary test surface):**
  - `createBreakdown` with an active session: subtask rows created, active session's `subtaskId` set to first subtask's ID, session not interrupted (no new `completedAt`/`cancelledAt`).
  - `createBreakdown` without an active session (pre-session breakdown from task detail): subtask rows created, no session modification.
  - `createBreakdown` rejects fewer than 2 subtasks.
  - `addSubtask` appends with correct order; `removeSubtask` deletes the row.
  - `removeSubtask` rejects removing a completed subtask or one with an active session.
  - `completeSubtask` on a mid-list subtask: marks it completed, ends current session, starts new session on next incomplete subtask with correct `subtaskId`.
  - `completeSubtask` on the last incomplete subtask: marks it completed, ends session, signals "last subtask" (does not auto-complete parent — UI handles the prompt).
  - `getSubtasks` returns subtasks in order, with completion state.
  - Subtask estimated duration: set on creation, reflected on the subtask row.
  - Prior art: `features/tasks/hooks/__tests__/useSession.test.tsx` (same `createTestStore` + render-hook pattern).

- **`useSession` (hook seam, modified):**
  - `start(taskId, subtaskId)` creates a session row with the given `subtaskId`.
  - `start(taskId)` without subtaskId creates a session row with null `subtaskId` (backward compatible).
  - Prior art: existing `useSession` tests, extended with the new parameter.

- **`useBreakdownPrompt` (hook seam, new):**
  - Fires when elapsed > estimate and task has no existing breakdown.
  - Does not fire when task has no estimate.
  - Does not re-fire after dismissal.
  - Does not fire when task already has subtasks.

- **Manual UI verification (run the app):** overtime prompt appears and is dismissible; breakdown bottom sheet creates subtasks; timer shows dual display; subtask completion auto-advances; last subtask prompts "add another?"; cancel preserves progress; task list shows progress chip; pre-session breakdown from task detail works; starting a pre-broken-down task lands on first incomplete subtask.

## Out of Scope

- Syncing subtasks to Todoist (they are local-only, ADR 0005).
- Nesting — subtasks cannot be broken down further.
- Reordering subtasks after creation.
- Collapsing/undoing a breakdown.
- Carrying breakdowns across recurring task occurrences.
- Component/integration test harness for React Native components.
- Changes to the summary/stats screens beyond the per-subtask completion summary (deeper analytics on subtask patterns, etc.).

## Further Notes

- The term **Subtask** is added to `GLOSSARY.md` (distinct from Todoist's native `parentId` hierarchy). The term **Breakdown** is also added. See ADR 0005 for the rationale behind local-only storage.
- **Sub-Session** (timer segments between pauses) and **Subtask** (breakdown items) are close in name. Code and UI should use the full words consistently to avoid confusion. Variable names: `subSession` vs. `subtask`, never abbreviated.
- The `subtasks` table should be excluded from sync reconciliation (it has no Todoist counterpart). Full-sync prune logic must not cascade-delete subtask rows when it prunes a parent task — subtasks cascade only when the `tasks` row is explicitly deleted.
- The overtime auto-prompt reuses the existing `fraction > 1` detection already in `TimerDial`. The prompt is a new layer on top, not a replacement of the existing red ring visual.

## Tickets

1. `01` — Schema: `subtasks` table and `subtaskId` on `sessions`
2. `02` — `useBreakdown` hook: subtask CRUD + session re-attribution
3. `03` — `useSession` modification: optional `subtaskId` on `start`
4. `04` — `useBreakdownPrompt` hook: overtime detection + dismiss state
5. `05` — Breakdown bottom sheet UI
6. `06` — Timer dual display: subtask elapsed + parent total
7. `07` — Subtask list in timer view + add/remove/switch
8. `08` — Subtask completion flow: auto-advance + "add another?" prompt
9. `09` — Parent direct completion with confirmation
10. `10` — Task list progress indicator chip
11. `11` — Cancel/resume with subtask preservation
12. `12` — Per-subtask completion summary
13. `13` — Task detail breakdown entry point (pre-session)
14. `14` — Docs: GLOSSARY updates, ADR 0005 (already written)
