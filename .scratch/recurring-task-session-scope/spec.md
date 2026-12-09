# Spec: Scope sessions to a single occurrence of a recurring task

Status: ready-for-agent

## Problem Statement

A user completes a recurring task (daily standup, weekly review, etc.). The next day, when that task's next occurrence appears and they tap in to work on it, the Task Timer greets them with every sub-session they ever logged against prior occurrences of this task — the "Sessions" sheet is already full, and the parent-total stopwatch starts partway through its target instead of at `0:00`. Instead of a clean slate for today's attempt, the user sees — and has to visually subtract — history from occurrences that are already in the past.

This happens because Todoist preserves the same `task.id` across every Occurrence (GLOSSARY: Occurrence), and the app stores Sessions keyed only by `taskId`. Nothing on a Session identifies which Occurrence it belonged to, so every per-task read returns the entire history.

## Solution

Each Occurrence of a recurring task should feel like a fresh slate in the active-task UI: no prior sub-sessions in the sessions list, no leaked time on the parent stopwatch, no pre-filled "time worked" on the task card. At the same time, the cross-occurrence Recurring Task Stats (average completion, beat rate) must keep working — history is valuable in that view, it's just noise everywhere else.

A Session, once started, is pinned to the Occurrence it was started in. When the Occurrence advances (the only way is a completion — Todoist moves `due.date` forward on `/close`), new Sessions belong to the new Occurrence and the active-task queries only surface those.

## User Stories

1. As a user with a daily recurring task, after I complete today's occurrence and tomorrow's occurrence appears, I want the Task Timer to show no prior sub-sessions, so that the sessions list reads as today's attempt only.
2. As a user starting a new occurrence of a recurring task, I want the parent-total stopwatch on the Task Timer to start at `0:00`, so that the elapsed display reflects only this occurrence's focused work.
3. As a user looking at the task list, I want the "Time worked" value on a recurring task card to reset to zero when a new occurrence begins, so that it tracks this occurrence's effort, not the lifetime total.
4. As a user with a recurring task that has been completed a few times, I want the Recurring Task Stats (average completion, beat rate) to keep showing history across every past occurrence, so that my sense of "am I getting faster at this?" is preserved.
5. As a user working on an overdue recurring task, I want any sub-sessions I log today to group under the same occurrence as sub-sessions I logged yesterday on the same still-overdue instance, so that a multi-day attempt reads as one coherent occurrence.
6. As a user with a non-recurring task, I want its sessions and sub-sessions to display exactly as they do today, so that this change is invisible to the parts of the app that don't involve recurrence.
7. As a user with an ad-hoc task that has no due date, I want sessions to appear in the Task Timer as they always have, so that the fix doesn't regress the no-due-date path.
8. As a user who previously worked on a recurring task before this change shipped, I accept that those pre-change sessions may not show up in the active-task UI on the current occurrence, so long as they're preserved in the store and continue to feed the Recurring Task Stats.
9. As a user who pauses a session on a recurring task and resumes it later on the same occurrence (same `dueDate`), I want both the paused and resumed sub-sessions to appear together as part of the current attempt, so that the pause/resume model keeps working.
10. As a user who cancels a session on a recurring task, I want the cancellation behavior to be unchanged by this fix, so that mid-attempt cancellations continue to clear the incomplete sub-session and preserve any completed ones.
11. As a user who completes a recurring task mid-session, I want the completed session (including its `occurrenceDate` snapshot) to land in the completed-today list and feed stats normally, so that the completion flow is unchanged.
12. As a user who breaks a recurring task down into subtasks within an occurrence, I want the subtask-attributed sessions for that occurrence to show up in the Task Timer and summary, and I want them left behind when the next occurrence starts (consistent with ADR 0005 — subtasks don't carry over), so that breakdown behavior stays occurrence-scoped.
13. As a user with a recurring task whose `dueDate` I manually edit (e.g. from Todoist's web app), I accept that this counts as moving to a new "occurrence" for the purposes of the active-task UI — prior sessions become hidden on that task — so that the same discriminator handles both server-advanced and user-edited due date changes.
14. As a user, I want the fix to require no new sign-in, migration dialog, or data import step, so that it just starts working on the next app load.

## Implementation Decisions

- The Occurrence identifier is the task's `dueDate` at the moment the Session started. This piggybacks on what Todoist already changes on each completion (`due.date` advances on `/close`) and on what the sync already brings through to our `tasks` row. No new identifier is generated; no mutation of the task row happens at completion time; no new table is introduced.
- The `sessions` schema gains one new cell: `occurrenceDate` (string). It is set once at session creation and never updated.
- The Session lifecycle module (`useSession`) is the only place that writes `occurrenceDate`. On `start`, it reads the task's current `dueDate` from the store and snapshots it onto the new Session row. A task with no `dueDate` leaves the cell unset.
- The per-task Session query seam adds `occurrenceDate` to its filter, matched against the task's current `dueDate` (read reactively via `useCell`). Tasks with no `dueDate` and Sessions with no `occurrenceDate` both resolve to the empty string, so the filter is a no-op for non-recurring and ad-hoc tasks.
- The same filter is added to the per-task time-spent read used by the task list and today-card. This is a one-line hedge; the symptoms we actually see are on the Task Timer, but keeping these two reads in lockstep prevents a visibly inconsistent UI.
- `SubtaskCompletionSummary` reads Sessions by `taskId` directly rather than through the query. It is reachable only immediately after completing a task — before the Occurrence advances — so a filter is not strictly required there, but it is added for consistency.
- The Recurring Task Stats read is explicitly **not** filtered by `occurrenceDate`. It is meant to span all Occurrences (GLOSSARY: Beat Rate).
- No data migration. Pre-existing Sessions have no `occurrenceDate` cell; after the change, they will only surface in the active-task UI on a recurring task whose `dueDate` has not advanced since the Session was created — rare for a single-user app. They remain visible to the Recurring Task Stats read.
- Sync is unaffected. `applyChangeSet` already overwrites the local task row with the server's new `dueDate` via `setRow`; that is how the active-task query naturally sees "the Occurrence advanced." No change in the Remote Source seam.
- Breakdown Subtasks (ADR 0005) are untouched by this spec. The existing rule that "a task's subtasks do not carry over to the next Occurrence" is independent; the occurrence-filtered session query also happens to hide the previous Occurrence's subtask-attributed sessions, which is the right behavior.
- A new ADR (0006) records the decision: Occurrence identified by snapshotting `tasks.dueDate` onto `sessions.occurrenceDate` at session creation; cross-occurrence stats preserved; no migration. GLOSSARY entries for Session and Occurrence get one line each pointing at the new cell.

### Modules modified

- `store` — session schema gains `occurrenceDate`.
- Session lifecycle (`useSession`) — snapshot `occurrenceDate` on session start.
- Per-task Session query (and its downstream consumers in the task list / today card / post-completion summary) — add the occurrence filter.

### Modules deliberately not modified

- Recurring Task Stats — stays cross-occurrence.
- Remote Source / sync — unchanged.
- Subtask lifecycle — unchanged.
- Any Session mutation other than `start` — unchanged (no backfill, no cleanup on complete/cancel/reopen).

## Testing Decisions

A good test here exercises a hook-level seam that already has test coverage and asserts an **observable outcome** (what the UI reads back), not an internal collaborator call. The fix is low-level enough that it's tempting to assert on raw store writes — resist that for anything beyond the schema-write test. All but one test should go through a React hook under `renderHook` with a fresh `createTestStore()`.

Pre-agreed seams under test:

1. **`useSession.start(taskId)`** — write seam. Observable: after `start`, the new `sessions` row's `occurrenceDate` cell equals the task's `dueDate` at the time of the call. Also: no `occurrenceDate` cell is written when the task has no `dueDate`. Catches: the snapshot behavior. Misses: anything about how the snapshot is later consumed.
2. **`useActiveTaskSessionsTable(taskId)`** — read seam. Observable: with two seeded Sessions under the same `taskId` and different `occurrenceDate` values and the task's current `dueDate` matching one, only the sub-sessions under the matching Session come back. A follow-up asserts the hook re-renders with the new filtered set when the task's `dueDate` is updated (simulating the post-completion sync). Catches: the filter is wired up to the task's reactive `dueDate`. Misses: the write side.
3. **`useRecurringTaskStats(taskId, estimate)`** — regression-guard read seam. Observable: Sessions with different `occurrenceDate` values all contribute to `totalCount` and the average. Catches: an accidental filter on the wrong hook. Misses: specific `occurrenceDate` boundary behavior (not relevant here).

Prior art lives next to these seams: `features/tasks/hooks/__tests__/useSession.test.tsx`, `store/hooks/queries/__tests__/useActiveSessionsQuery.test.tsx`, `features/tasks/hooks/__tests__/useRecurringTaskStats.test.ts`. The red tests have already been written (see the Comments section below for the status).

`useTaskTimeSpent` is modified for consistency and could be tested at the same read-seam level as #2, but its behavior piggybacks on the same filter. Treat it as covered transitively unless implementation diverges.

## Out of Scope

- Any change to how Occurrences are represented on the task itself (no `occurrenceId` column on `tasks`, no new generated UUID per completion).
- Any data migration for Sessions created before this change.
- Any change to the Recurring Task Stats aggregation window (still the five most recent completions).
- Backfilling `occurrenceDate` from Session `completedAt` / `start` timestamps.
- Handling of tasks whose `dueDate` is cleared entirely (to unknown) after sessions exist — treated as degenerate: Session filter resolves to the empty string on both sides.
- The pre-existing query-id collision between `useActiveSessionsQuery` and `useActiveSubSessionsQuery` surfaced by the test `each query keeps its own results when the IDs share a value`. Noted and left for a separate ticket.
- Any UI label changes — "Time worked" stays "Time worked", "Sessions" sheet stays as-is; only what they *contain* changes.

## Further Notes

- The fix depends on Todoist advancing `due.date` on `/close` for recurring tasks. For the standard Todoist recurrences used in practice this is always a strictly later date, so the before/after `dueDate` will differ and the Session filter will cleanly partition history. A recurrence that produced the same date twice would merge two Occurrences into one, but none of Todoist's documented recurrences do that.
- A user manually editing `dueDate` (from Todoist web) counts as moving to a new Occurrence for this fix's purposes. This is an accepted approximation, not a bug.
- `useSync.applyChangeSet` uses `setRow`, which replaces the whole task row. This is already how `completedAt` gets cleared on the next sync after a recurring completion; the same mechanism cleanly advances `dueDate`, which is exactly what this fix depends on.
- The one-line filter in `SubtaskCompletionSummary` is defensive. It can be dropped if a later audit shows the summary is only ever rendered before the next sync, but keeping two sibling reads consistent is cheaper than remembering that invariant.

## Comments

_2026-12-08_ — Red tests added at the three seams above and confirmed failing against `main`. All 4 red tests fail as intended; 3 regression-guard tests pass. The pre-existing `useActiveSessionsQuery` / `useActiveSubSessionsQuery` shared-ID test also fails on `main`, unrelated to this spec.
