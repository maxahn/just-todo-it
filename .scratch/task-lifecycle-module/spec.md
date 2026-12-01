Status: ready-for-agent

# Deepen the Task Lifecycle Module

## Problem Statement

All task state and behavior lives in one god module, `TasksContext`, exposing a 17-member interface that mixes four unrelated concerns: Active Task tracking, Session lifecycle, task-data edits, and Remote Source sync. Because the context value is a fresh object every render, every consumer re-renders on any change. Three interface members (`getIsActive`, `getTotalSessionsDuration`, `removeSession`) are permanent stubs that always return `false`/`0`/nothing, and one of them (`removeSession`) is wired to a visible Sub-Session delete button that does nothing when pressed. The vocabulary is inconsistent — the hook file is named for a "Mission" concept the glossary never defines, while the glossary's real terms are Active Task, Session, and Sub-Session.

A maintainer or agent trying to understand or change session behavior must read one large file that tangles timer state, mutations, API sync, and entity tracking, with no seam at which any one concern can be exercised in isolation.

## Solution

Dissolve the single context into three focused modules organized by concern, each a plain hook reading from TinyBase directly rather than from a shared React context. State is read through TinyBase's own granular subscriptions; actions are grouped by the concern they belong to. The Remote Source (Todoist today) is reached through an abstract interface rather than called directly. Dead stubs and the dead UI they power are removed. The "Mission" vocabulary is retired in favor of the glossary's canonical **Active Task**.

Behavior is preserved exactly — this is a structural refactor, not a behavior change. The end user sees the same screens behaving the same way (minus a button that never worked).

## User Stories

1. As a user, I want starting, pausing, resuming, completing, and cancelling a Session to behave exactly as before, so that the refactor is invisible to me.
2. As a user, I want selecting a task from the list to make it the Active Task without starting a Session, so that browsing and deferring still work as before.
3. As a user, I want pressing "Start Task" to set the Active Task and open a Session with its first Sub-Session, so that focusing on a task works as before.
4. As a user, I want pausing to end the current Sub-Session and resuming to open a new one, so that timer segmentation is unchanged.
5. As a user, I want completing a task to mark it done locally, close it in the Remote Source, and finish the Session, so that completion still syncs to Todoist.
6. As a user, I want completing a task that is currently paused to finish cleanly without crashing, so that the existing paused-completion behavior is preserved.
7. As a user, I want cancelling a Session to preserve completed Sub-Sessions and discard only the incomplete one, so that the existing cancellation behavior is preserved.
8. As a user, I want to set and adjust a task's Estimated Duration on the task card, so that estimate editing still works.
9. As a user, I want the task list and the current-task screen to refresh from the Remote Source on pull-to-refresh, so that syncing still works.
10. As a user, I want tasks to sync from the Remote Source once when the app starts, so that I see current tasks without a manual refresh.
11. As a user, I want the refreshing spinner to reflect sync state consistently across every screen that triggers or observes a sync, so that the indicator is never out of step.
12. As a user, I no longer want a non-functional delete (X) button on Sub-Session rows, so that the UI contains no controls that do nothing.
13. As a maintainer, I want Active Task concerns in one module with a 3-member interface, so that I can reason about task selection without reading unrelated code.
14. As a maintainer, I want Session lifecycle in one module exposing only its real transitions, so that session bugs are localized to one place.
15. As a maintainer, I want Remote Source sync in one module, so that fetch-and-replace logic lives in one place.
16. As a maintainer, I want each consumer to depend only on the module whose concern it uses, so that an unrelated change does not re-render or recompile it.
17. As a maintainer, I want no permanent stub methods in any interface, so that every member does something real.
18. As a maintainer, I want the Remote Source reached through an interface rather than called directly, so that a different todo backend (or our own) can be substituted later.
19. As a maintainer, I want the code to use "Active Task" and never "Mission", so that the vocabulary matches the glossary.
20. As a maintainer, I want `TasksContext`/`TasksProvider` removed from the provider tree, so that there is one fewer level and no redundant re-render source.
21. As a future agent, I want the three hook interfaces to be the single documented seam for lifecycle tests, so that I can write characterization tests against them in the follow-up store-consolidation work.
22. As a maintainer, I want behavior-preservation verified by the existing pure-utility tests staying green plus typecheck, lint, and a manual lifecycle smoke, so that I can trust the move without new test infrastructure.

## Implementation Decisions

### Module split (replaces `TasksContext`)

The single context is replaced by three plain hooks reading TinyBase directly. There is **no** React context or provider for task state (see ADR 0001). Modules and their interfaces:

- **Active Task** hook — reads `activeTaskId`; `setActiveTask(id)` (selection only, no Session); `updateTaskExtra(id, update)` (edit the Active Task's local metadata, e.g. Estimated Duration).
- **Session** hook — owns the full lifecycle. Reads `activeSessionId`, `activeSubSessionId`, `isTimerPaused`, and `isCompleting`. Transitions: `start(taskId)` (sets Active Task + opens Session + first Sub-Session), `togglePause()`, `cancel()`, `complete(taskId)`. The helpers that start/finish Sub-Sessions and finish the Session are private to this module; they are not part of the public interface.
- **Sync** hook — reads `isSyncing`; `sync()` performs the inbound fetch-and-replace via the Remote Source. A companion `useSyncOnMount()` runs `sync()` exactly once on app start.

### Session transition set (correction to the original review)

`finishSession` is **not** a public transition — nothing outside the module calls it; it is only invoked inside `complete()`. The public Session transitions are exactly `start`, `togglePause`, `cancel`, `complete`.

### `complete()` does two jobs, deliberately

`complete(taskId)` marks the task completed locally, finishes the Session, and closes the task in the Remote Source. It stays a single terminal transition on the Session module (not split into a separate "sync" call) because it is one user action; the Remote Source close is delegated to the Remote Source interface internally.

### `start()` ownership

`start(taskId)` belongs to the Session module and sets the Active Task as part of starting. `setActiveTask(id)` on the Active Task module remains for selection-only flows (task list, defer) that pick a task without opening a Session.

### Task-data edits

`updateTaskExtra` moves to the Active Task module. `updateTask` leaves the public interface entirely; it becomes a private store write inside `complete()` (its only caller, which sets `isCompleted`).

### Remote Source seam

Introduce an abstract **Remote Source** interface with `fetchTasks()` and `closeTask(id)`, and a single Todoist implementation (see ADR 0002). The Sync module and `complete()` depend on this interface, not on Todoist calls directly. Inbound sync remains one-way fetch-and-replace behaviorally; the offline/bidirectional engine is explicitly deferred to its own future effort.

### Shared transient flags

`isSyncing` is promoted to a TinyBase value so it is shared across every screen that triggers or observes a sync, now that there is no provider to hold shared `useState`. `isCompleting` stays local to the Session module, because it is both triggered and read in the same place (the task card). This is a schema addition to the store's value schema.

### Mount-time sync

The provider's mount effect is replaced by `useSyncOnMount()`, called once from the root layout inside the store provider, so the one-time startup sync is preserved without a task-state provider.

### Deletions

Remove: the `TasksContext`/`TasksProvider` module; the "Mission"-named hook file that re-exported the context; the three stub members (`getIsActive`, `getTotalSessionsDuration`, `removeSession`); and the Sub-Session delete (X) button and its wiring (dead UI — real Sub-Session deletion is a separate future feature, not implemented here).

### Consumer migration

Every consumer of the old `useTasksAndSessions()` is repointed to the specific module(s) it uses: the task list and current-task screens to Active Task + Sync; the timer screen to Active Task; the task card to Session + Active Task; the timer component to Session + Active Task. The provider is removed from the root layout and `useSyncOnMount()` added there.

### Documentation

Update the project reference doc's provider-tree diagram and its "WIP stubs" notes, which become stale once the provider and stubs are gone. Glossary already updated (Active Task, Remote Source; "Mission" retired) and ADRs 0001 and 0002 already recorded.

## Testing Decisions

Per the scoping decision, this candidate adds **no new automated tests and no new test infrastructure** — the injectable-store / hook-test harness is deferred to the follow-up store-consolidation effort.

- **What a good test is here:** one that exercises external behavior at a seam, not implementation details. For the deferred lifecycle tests, that means driving a hook's public transitions and asserting observable store/Remote-Source outcomes — never asserting private helpers or internal call order.
- **Seam identified for the follow-up effort (highest seam, ideally one):** the three hook interfaces (Active Task, Session, Sync) driven over an in-memory TinyBase store with a fake Remote Source. This one harness can characterize the whole lifecycle (start → pause/resume → complete, and start → cancel) and the fetch-and-replace sync. The follow-up effort builds this harness; this spec only names it.
- **Verification for this candidate:** the existing pure-utility tests (sum of Sub-Session durations, time formatting, task sorting) must stay green; typecheck passes; lint passes; and a manual smoke covers select → start → pause/resume → complete, select → start → cancel, defer, and pull-to-refresh.
- **Prior art:** the repo's existing tests are all pure-utility tests of constructed inputs. There is no hook or component test harness yet — which is why the lifecycle seam is handed forward rather than built now.

## Out of Scope

- The timer/sync/overdue bug fixes tracked separately (the `await`-missing sync call, stale defer offset, `isSyncing` never set true, and the timer-internal bugs) — these ride with their own tickets and the timer-extraction effort.
- Building the injectable in-memory store and the hook-level test harness — deferred to the store-consolidation effort.
- The offline-first / bidirectional outbound sync engine — deferred to its own effort per ADR 0002; the inbound drop-and-replace robustness gap is noted there as the trigger to revisit.
- Implementing real Sub-Session deletion (only the dead button is removed here).
- Renaming the task-card component away from its "Mission" name — cosmetic, can follow later.
- Store consolidation and dead-data-layer cleanup (separate candidates).

## Further Notes

- This spec implements Candidate 1 of the 2026-11-27 architecture review. Recommended order places it after the dead-code cleanup and before the store consolidation.
- The original review listed the Session interface as `start/pause/finish/cancel` and placed `completeTask` under "Sync". Both were corrected during grilling: `finish` is not public (internal to `complete`), and `complete` is a Session transition. This spec reflects the corrected shape.
- Removing the provider means `isSyncing` must be shared through TinyBase; this is the one unavoidable schema change in an otherwise move-only refactor.
- The provider-tree diagram in the project reference doc currently documents `TasksProvider` as central; after this change that is deliberately false, which ADR 0001 records so a future reader does not "restore" it.
