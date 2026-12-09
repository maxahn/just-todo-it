# Glossary

## Completion Time

The total focused work time for a single completed occurrence of a task. Computed as the sum of all sub-session durations (start-to-end) within the session, excluding pauses. Does not include wall-clock idle time between pause and resume.

## Recorded Time

The live total of focused work time across a set of [Sub-Session]s — a single session's, a task's across all its sessions, or everything clipped to a window (e.g. today). A still-running sub-session counts up to the current moment; a span whose end precedes its start contributes zero. Owned by the session-rollups module (`features/tasks/utils/sessionRollups.ts`), which is the single place the duration rule, the Session→Sub-Session join, and [Completion Time] extraction live. [Completion Time] is the snapshot of this quantity for one session at the moment it completes; Recorded Time is the same measurement computed live and in aggregate.
_Avoid_: elapsed, time logged (when the specific quantity is meant).

## Occurrence

One completion cycle of a recurring task. Each time a recurring task is completed and Todoist advances its due date, that counts as one occurrence. Todoist preserves the same task ID across occurrences. In the store, an occurrence is identified on a Session by the `occurrenceDate` cell — a snapshot of `tasks.dueDate` taken at session start — rather than by a separate identifier on the task (ADR 0006).

## Estimated Duration

How long a task is expected to take, in minutes. **Optional** — a task may have no estimate at all, in which case the focus timer counts up from `0:00` instead of down from a target. The estimate syncs with the task's Todoist [Duration] in both directions, with the local value authoritative on pull: a pull *seeds* the estimate from Todoist when none exists locally, but never overwrites or clears one that does, and editing it in the app pushes back to Todoist (ADR 0004). Stored on `tasks_extra` as the current estimate, and snapshotted on the Session record at completion time for historical reference.
_Avoid_: implying a default (there is none — absent means "no estimate").

## Duration

Todoist's native per-task duration field, expressed as an amount plus a unit (`"minute"` or `"day"`). The app converts it to whole minutes at the sync boundary — a `"day"` value expands to `amount * 1440` — and stores only minutes, so what it writes back is always in minutes. The local [Estimated Duration] syncs with this value both ways, but once set locally it wins on pull — Todoist only seeds it when absent (ADR 0004).

## Beat Rate

The fraction of past occurrences where the completion time was less than or equal to the current estimated duration. Expressed as a fraction (e.g., "3/5 under estimate"), not a percentage. **Undefined when a task has no [Estimated Duration]** — with nothing to beat, the stat is not computed and not shown (the average completion time still is).

## Session

One continuous attempt to work on a task, from pressing "Start Task" to either completing or cancelling. Contains one or more sub-sessions. Each Session carries an `occurrenceDate` (snapshot of `tasks.dueDate` at start time) that pins it to one [Occurrence] of a recurring task (ADR 0006).

## Sub-Session

A single uninterrupted timer segment within a session. Pausing the timer ends the current sub-session; resuming starts a new one. Each sub-session records a start timestamp, an optional end timestamp, and a distraction count.

## Active Task

The single task currently selected for focus. A task can be made active without starting a session (browsing/deferring), or made active as part of starting a session. Tracked by the `activeTaskId` store value.
_Avoid_: Mission, Active Mission, Current Mission.

## Subtask

A local-only child of a task, created when the user breaks a task down into smaller pieces. Each subtask has a title, an order, and an optional estimated duration. Subtasks are stored in TinyBase only — they are not synced to Todoist and are distinct from Todoist's native sub-tasks (via `parentId`). A task's subtasks do not carry over to the next occurrence of a recurring task.
_Avoid_: sub-task (hyphenated), checklist item, step.

## Breakdown

The act of splitting a task into two or more subtasks. Can happen mid-session (prompted at overtime or triggered manually) or before starting, from the task detail view. Once created, a breakdown is permanent — it cannot be collapsed back into a flat task. The session active at the time of breakdown continues uninterrupted and is re-attributed to the first subtask.
_Avoid_: decomposition, split.

## Sync Token

An opaque cursor returned by the Todoist `/sync` endpoint that marks "everything up to here has been seen." The app persists it and sends it on the next sync to receive only what changed since; the literal `*` requests a full sync. A token the server rejects (invalid/expired) forces a fresh full sync.
_Avoid_: cursor (that term is already used for `/tasks` REST pagination, which is a different thing).

## Remote Source

The abstracted backend that task changes are pulled from and completions are pushed to. Todoist is the only implementation today, but the app depends on the `TaskRemoteSource` interface (`pullChanges`, `closeTask`), not on Todoist directly, so another provider or a self-hosted backend can be substituted. Its operations are `pullChanges`, `closeTask`, `reopenTask`, and `updateTaskDuration` (the one outbound field write, added by ADR 0004). `pullChanges(sinceToken)` returns a changeset (upserts, deletions, a next Sync Token, and whether the server did a full sync), not a full table; the caller owns persisting the token and merging into the store.
_Avoid_: API, backend (when the abstraction is meant).
