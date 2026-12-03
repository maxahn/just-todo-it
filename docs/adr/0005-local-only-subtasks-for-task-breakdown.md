# Local-only subtasks for mid-session task breakdown

**Context.** Users sometimes start a task that turns out to be larger than estimated. The timer goes overtime, but the only options are to complete or cancel — there's no way to decompose the work in-flight. Todoist has native subtasks (via `parentId`), and the app already passes that field through, so wiring into Todoist's hierarchy was the obvious choice.

**Decision.** Subtasks are local-only TinyBase rows, not Todoist sub-tasks.

- A new `subtasks` table stores `id`, `parentTaskId`, `title`, `order`, `estimatedDuration` (optional), and `isCompleted`. A nullable `subtaskId` is added to the `sessions` table to attribute a session to a specific subtask.
- Breakdown can happen mid-session (auto-prompted at overtime, or from the overflow menu) or before starting (from the task detail view). A minimum of two subtasks is required. The session active at the time of breakdown continues uninterrupted and is re-attributed to the first subtask.
- Completing the last subtask prompts "add another?" before completing the parent task. The parent can also be completed directly with a confirmation when incomplete subtasks remain.
- Breakdowns are permanent (no undo) and do not carry over to the next occurrence of a recurring task.

**Why not Todoist subtasks.** Breakdown is a time-management response to an in-progress session, not project planning. Pushing ephemeral decomposition items to Todoist would pollute the user's project with temporary artifacts, add API round-trips during an active timer, and introduce sync edge cases (what if the user edits or deletes them in Todoist mid-session?). Keeping them local sidesteps all of that. If the user wants persistent subtasks visible across clients, they already have Todoist's native feature for that — this serves a different purpose.

**Consequences.** Subtask data is invisible outside the app. If the user switches to Todoist mid-task, they won't see the breakdown. This is acceptable because the breakdown is a session tool, not a task property — it exists to structure the current work, not to describe the task to other systems. Because subtasks have no Todoist counterpart, they are **excluded from sync reconciliation**: a full-sync prune that removes a parent task by absence deliberately leaves its subtask rows untouched (the `cascadeDeleteTask` path in `useSync.ts` removes only the `tasks` and `tasks_extra` rows). Subtask rows are only removed when a `tasks` row is explicitly deleted by the app — never as a side effect of a sync.
