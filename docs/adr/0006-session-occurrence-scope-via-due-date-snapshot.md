# Session occurrence scope via `dueDate` snapshot

**Context.** Todoist preserves the same `task.id` across every [Occurrence] of a recurring task — each `/close` on a recurring task just advances `due.date` on the server. The app stores Sessions keyed only by `taskId`, so a per-task read returns every Session ever logged against that task. On the Task Timer this is visible immediately on the next occurrence: the Sessions sheet is already populated with prior-day history, the parent-total stopwatch starts partway through its target, and the task card's "Time worked" is a lifetime total instead of today's attempt.

**Decision.** Sessions are scoped to a single Occurrence by snapshotting the task's current `dueDate` onto the Session at creation.

- The `sessions` schema gains one nullable cell: `occurrenceDate` (string).
- `useSession.start` reads `tasks.dueDate` from the store at the moment of session creation and writes it onto the new Session row. A task with no `dueDate` leaves the cell absent; the write never persists `""`.
- Per-task Session reads (`useActiveSessionsQuery`, `useTaskTimeSpent`, and the defensive filter in `SubtaskCompletionSummary`) match the Session's `occurrenceDate` against the task's current `dueDate`, read reactively. Absent-on-either-side resolves to `""`, so the filter is a no-op for non-recurring and ad-hoc tasks.
- `useRecurringTaskStats` is deliberately **not** filtered. The GLOSSARY: [Beat Rate] and average completion time are meant to span all Occurrences — history is the whole point of that view.

**Why not a new `occurrenceId` per completion.** Generating a fresh UUID per completion would require mutating the `tasks` row on `/close` (or introducing a new `occurrences` table) and keeping that identifier consistent across local completion, sync pull-back, and any manual edit from Todoist's web app. `dueDate` is already the thing Todoist advances on every completion and is already in the task row via `useSync.applyChangeSet`'s `setRow` call, so no new identifier, table, or write path is needed.

**Why not a dedicated `occurrences` table.** Same cost as above without a user-visible benefit. The Session row is the natural home for "which occurrence did this belong to" — it's already written once at start and never updated. A table would add a join to every per-task read for no new capability.

**Why not mutate the task row at completion time.** Any mutation we write locally has to survive the next sync. Letting Todoist's server be the source of truth (via the `dueDate` it returns on the next pull) is the cheapest path; `setRow` already overwrites the local task row on pull, which is exactly the signal the active-task query needs to see "the Occurrence advanced."

**Consequences.**

- **No data migration.** Pre-existing Sessions have no `occurrenceDate` cell. After the change, they only surface in the active-task UI on a recurring task whose `dueDate` has not advanced since the Session was created — rare for a single-user app. They remain visible to `useRecurringTaskStats`, which does not filter.
- **A manual `dueDate` edit counts as a new Occurrence.** If a user edits `due.date` from Todoist's web app, the sync pulls the new value via `setRow` and the active-task UI treats the prior Sessions as belonging to a prior Occurrence. This is an accepted approximation, not a bug — the same discriminator cleanly covers server-advanced completions and user-edited changes.
- **Pause/resume within an Occurrence just works.** All sub-sessions created between `start` and `complete` share the same parent Session, which carries one `occurrenceDate`.
- **Breakdown Subtasks (ADR 0005) are untouched.** The "subtasks don't carry over to the next Occurrence" rule is independent; the occurrence-filtered session query also happens to hide the previous Occurrence's subtask-attributed sessions, which is the right behavior.
- **Sync is unaffected.** `useSync.applyChangeSet` already uses `setRow` to overwrite the full task row on pull — the same mechanism that clears `completedAt` on a recurring-task re-open cleanly advances `dueDate` here.
- **No new sign-in, migration dialog, or import step.** The fix is active on the next app load.

[Occurrence]: ../../GLOSSARY.md#occurrence
[Beat Rate]: ../../GLOSSARY.md#beat-rate
