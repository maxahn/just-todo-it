# Glossary

## Completion Time

The total focused work time for a single completed occurrence of a task. Computed as the sum of all sub-session durations (start-to-end) within the session, excluding pauses. Does not include wall-clock idle time between pause and resume.

## Occurrence

One completion cycle of a recurring task. Each time a recurring task is completed and Todoist advances its due date, that counts as one occurrence. Todoist preserves the same task ID across occurrences.

## Estimated Duration

The user's pre-session prediction of how long a task will take, in minutes. Stored in `tasks_extra` as the current estimate, and snapshotted on the Session record at completion time for historical reference.

## Beat Rate

The fraction of past occurrences where the completion time was less than or equal to the current estimated duration. Expressed as a fraction (e.g., "3/5 under estimate"), not a percentage.

## Session

One continuous attempt to work on a task, from pressing "Start Task" to either completing or cancelling. Contains one or more sub-sessions.

## Sub-Session

A single uninterrupted timer segment within a session. Pausing the timer ends the current sub-session; resuming starts a new one. Each sub-session records a start timestamp, an optional end timestamp, and a distraction count.

## Active Task

The single task currently selected for focus. A task can be made active without starting a session (browsing/deferring), or made active as part of starting a session. Tracked by the `activeTaskId` store value.
_Avoid_: Mission, Active Mission, Current Mission.

## Remote Source

The abstracted backend that tasks are fetched from and completions are pushed to. Todoist is the only implementation today, but the app depends on the `TaskRemoteSource` interface (`fetchTasks`, `closeTask`), not on Todoist directly, so another provider or a self-hosted backend can be substituted.
_Avoid_: API, backend (when the abstraction is meant).
