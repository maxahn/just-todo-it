# Two-way duration sync — spec

Status: resolved

## Problem Statement

Every task looks like it has a **25-minute estimate**, even ones the user never touched. The number isn't read from Todoist and isn't a single setting — it's hardcoded as a TinyBase schema default plus several `?? 25` fallbacks in the UI. Meanwhile Todoist has a native per-task **duration** that the app deliberately ignores, so the estimate the user sees in Task Focus and the duration they set in Todoist can never agree. The user wants the estimate to *be* their Todoist duration, with no made-up default: a task with no duration should simply have no estimate.

## Solution

Make Estimated Duration mirror Todoist's native duration, synced **two ways**:

- **Pull (Todoist → local):** each sync writes Todoist's duration into the local estimate, clearing it when Todoist has none. Todoist is the source of truth on pull.
- **Write-back (local → Todoist):** editing the estimate in the app immediately pushes it to Todoist (fire-and-forget, the same style as the existing `closeTask`).
- **No default:** the 25-minute default and every `?? 25` fallback are removed. A task with no Todoist duration and no in-app edit has no estimate. When a task has no estimate, the focus timer counts **up** from `0:00` instead of counting down from a fabricated target.

## User Stories

1. As a Task Focus user, I want a task's estimate to show the duration I set in Todoist, so that the two apps agree.
2. As a user who set `15m` on a task in Todoist, I want Task Focus to show `15m`, so that I don't have to re-enter it.
3. As a user who set a `1 day` duration in Todoist, I want it interpreted sensibly as minutes, so that the estimate isn't nonsensically small.
4. As a user with tasks I never estimated, I want them to show **no estimate** rather than a fake `25m`, so that the UI reflects reality.
5. As a user, I want a task's estimate to update to match Todoist after I change the duration there and reopen the app, so that Todoist stays authoritative.
6. As a user who removes a duration in Todoist, I want the estimate in Task Focus to clear on the next sync, so that stale estimates don't linger.
7. As a user, I want to set an estimate on a task inside Task Focus, so that I can plan without switching to Todoist.
8. As a user, I want an estimate I set in Task Focus to appear on that task in Todoist, so that my planning is reflected everywhere.
9. As a user, I want to adjust an estimate with the +/- nudges on the current task, so that I can refine it quickly, and have that change reach Todoist.
10. As a user, I want to remove an estimate entirely from within Task Focus, so that a task can return to having no estimate (and lose its Todoist duration).
11. As a user starting a focus session on a task **with** an estimate, I want the timer to count down from that estimate as it does today, so that I can race it.
12. As a user starting a focus session on a task **with no** estimate, I want the timer to count up from `0:00` with no "Estimated" line, so that I can still track elapsed time without a fake target.
13. As a user viewing a recurring task with an estimate, I want to see my beat rate (how often I came in under estimate), as today.
14. As a user viewing a recurring task with no estimate, I want to still see my average completion time but no beat rate, so that the stat isn't fabricated against a target that doesn't exist.
15. As a user, I want my completed-session history to record the estimate that was in effect (or none), so that past stats stay accurate.
16. As a user who is offline, I want an in-app estimate edit to still update locally, so that the app stays usable; I accept that the change may not reach Todoist until I edit again while online.
17. As a user, I want the task list and task cards to omit the clock/duration line when a task has no estimate, so that "no estimate" reads cleanly.

## Implementation Decisions

- **Estimated Duration becomes optional.** `tasks_extra.estimatedDuration` loses its schema default and is typed `number | undefined`; `Session.estimatedDuration` is likewise optional. Absent means "no estimate". This is the project's [Estimated Duration] concept, now defined as a mirror of Todoist's native **duration** (add a Duration glossary term).
- **The visible "25m" is removed at its real source.** Synced-but-unedited tasks already have no `tasks_extra` row, so the `undefined` is produced by consumer `?? 25` fallbacks, not the schema default. All fallbacks must be removed, not just the schema default.
- **Pull carries duration through the existing changeset.** `SyncItem` gains Todoist's `duration` (`{ amount, unit: "minute" | "day" } | null`). A pure helper converts it to whole minutes (`"day"` expands via `amount * 1440`), returning `null` when absent. `TaskChange` gains an `estimatedDurationMinutes: number | null | undefined` field (number sets, `null` clears, `undefined` leaves untouched — only hand-built changes are undefined). `applyChangeSet` writes it to `tasks_extra` **inside the same transaction** as the task upsert, via `setPartialRow` (preserving `anxietyLevel`/`difficulty`) or `delCell`, never `setTable` (ADR 0003 invariant preserved).
- **Write-back is an immediate POST behind the Remote Source seam.** `TaskRemoteSource` gains `updateTaskDuration(id, minutes | null)`, implemented over REST `POST /api/v1/tasks/{id}` with body `{ duration, duration_unit: "minute" }`, or `{ duration: null }` to clear. The app only stores minutes, so it always writes `"minute"`. A new `useActiveTask().setEstimatedDuration(id, minutes | null)` writes locally first, then fires the POST fire-and-forget (rejection logged, never blocks or reverts the local write) — mirroring how `closeTask` is called in `useSession().complete()`. The existing generic `updateTaskExtra` stays for the local-only fields (`anxietyLevel`, `difficulty`) and does **not** hit the network.
- **This fires ADR 0002's deferred-outbound-engine trigger for duration only.** A new **ADR 0004** records: mirror-both-ways, immediate POST (no offline mutation queue), and the accepted limitation below. The general outbound engine stays deferred for all other fields.
- **Timer behavior is estimate-driven.** `Stopwatch` takes an optional `estimatedSeconds`: present → count down + show "Estimated:" (today's behavior); absent → count up from `0:00`, no estimate line, no negative. `TaskTimer` passes the estimate through, or `undefined` when there is none.
- **Recurring stats tolerate a missing estimate.** `computeRecurringTaskStats` accepts an optional estimate; with none, it returns the average and total but a `null` beat count (nothing to beat). Consumers render the beat fraction only when it's present.
- **No-estimate UI states.** `MissionTask` shows "Not set" and its +/- nudges start from zero (nudging to ≤ 0 clears). `TaskListItem` offers an "Add estimate" affordance when none exists and a "Remove estimate" action when one does; the clock/duration line is hidden when there's no estimate. `TaskCard` already guards on a truthy estimate.

### Precedence (accepted behavior)

- On **pull**, Todoist wins: the estimate is overwritten with Todoist's value (or cleared).
- On **in-app edit**, the local value is written and pushed to Todoist.
- Because inbound sync runs **once on app mount** (ADR 0003) and write-back has no retry queue, an edit made offline is not retried and the next mount-pull will overwrite the local value with Todoist's older one. Accepted, consistent with `closeTask`.

## Testing Decisions

Good tests here assert **external behavior at a seam**, not component internals. This repo tests at hook/adapter/util seams and has **no** component-test harness; UI behavior is verified by running the app. We keep that shape (confirmed with the developer):

- **`todoistDurationToMinutes` (pure util, new):** `null`/`undefined` → `null`; `{15,"minute"}` → `15`; `{1,"day"}` → `1440`. Prior art: `store/util/__tests__/formatTask.test.ts`.
- **`TodoistRemoteSource` (adapter seam):** a `/sync` item's native duration appears on the change as `estimatedDurationMinutes` (minute and day cases); `updateTaskDuration` issues `POST /tasks/{id}` with the right body for a set and for a clear. Prior art: `features/tasks/remote/__tests__/TodoistRemoteSource.test.ts` (extend the two existing changeset assertions to include the new field).
- **`applyChangeSet` (merge seam, highest point for pull behavior):** a change with a numeric duration writes `tasks_extra.estimatedDuration`; `null` clears it while preserving other `tasks_extra` cells; `undefined` leaves an existing estimate untouched; the no-`setTable` / thrown-pull-leaves-state invariants still hold. Prior art: `features/tasks/hooks/__tests__/useSync.test.tsx`.
- **`computeRecurringTaskStats` (pure util):** with no estimate, returns avg/total and a `null` beat count, no NaN. Prior art: `features/tasks/utils/__tests__/computeRecurringTaskStats.test.ts`.
- **Default removal:** `store/util/__tests__/backfillSessionCompletionData.test.ts` asserts the 25 default in **two** places (the "no tasks_extra row" test and the "deleted task" edge case) — both change to expect no `estimatedDuration` cell.
- **Manual UI verification (run the app):** a Todoist duration shows as the estimate; a task without one shows "no estimate"; count-up timer on a no-estimate task; an in-app edit lands in Todoist; a Todoist-side change/removal reflects after relaunch.

## Out of Scope

- A general outbound mutation queue / offline retry engine (ADR 0002 stays deferred for content/priority/due date).
- Periodic or app-foreground sync — cadence stays once-on-mount (ADR 0003).
- Pushing any field other than duration back to Todoist.
- The dormant `tasks.durationAmount` / `durationUnit` columns — left unused; the estimate lives on `tasks_extra.estimatedDuration`.
- Component/integration test harness for RN components.

## Further Notes

- Todoist only accepts a duration on a task that has a due date/time; a write-back to a task without one may be rejected remotely — logged, local value kept.
- Pre-existing noise an implementer should ignore: `npx tsc --noEmit` reports many errors in vendored `components/ui/*` (gluestack); `features/tasks/utils/__tests__/formatTime.test.ts` has a pre-existing locale/timezone failure. Neither is caused by this feature.

## Tickets

1. `01` — Pull translation: `SyncItem.duration`, `todoistDurationToMinutes`, `TaskChange.estimatedDurationMinutes`
2. `02` — Apply pulled duration to `tasks_extra` in `applyChangeSet`
3. `03` — Write-back: `updateTaskDuration` on the Remote Source + `setEstimatedDuration`
4. `04` — Remove the 25m default; "no estimate" everywhere
5. `05` — Count-up timer when there is no estimate
6. `06` — Recurring stats tolerate a missing estimate
7. `07` — Docs: ADR 0004, GLOSSARY, reference docs
