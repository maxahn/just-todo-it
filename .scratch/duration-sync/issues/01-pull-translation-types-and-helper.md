Status: resolved

# Pull translation: `SyncItem.duration`, `todoistDurationToMinutes`, `TaskChange.estimatedDurationMinutes`

## What

Surface Todoist's native duration on the inbound path and translate it to whole minutes, carrying it through the existing changeset. No merge/apply yet (that's ticket `02`) — this ticket is pure types + translation + their tests.

## Where

- `features/tasks/types.ts` — add to `SyncItem`: `duration?: { amount: number; unit: "minute" | "day" } | null;`. (The commented-out `duration` note on `TodoistTask` can stay; the `/sync` path uses `SyncItem`.)
- `store/util/formatTask.ts` — add and export `todoistDurationToMinutes(duration: SyncItem["duration"]): number | null`: `null` when falsy; `amount` when `unit === "minute"`; `amount * 1440` when `unit === "day"`. `formatTask` itself is unchanged (duration lives on `tasks_extra`, not `Task`).
- `features/tasks/remote/types.ts` — add to `TaskChange`: `estimatedDurationMinutes?: number | null` (number sets, `null` clears, `undefined` = leave untouched). Document the three states.
- `features/tasks/remote/TodoistRemoteSource.ts` — in `toChangeSet`, set `estimatedDurationMinutes: todoistDurationToMinutes(item.duration)` on each change.

## Acceptance criteria

- `SyncItem` carries optional `duration`; `TaskChange` carries optional `estimatedDurationMinutes`.
- `todoistDurationToMinutes` exported and unit-tested: `null`/`undefined`→`null`, `{15,"minute"}`→`15`, `{1,"day"}`→`1440`.
- `TodoistRemoteSource.test.ts`: the two existing "maps items to changes" assertions include `estimatedDurationMinutes: null` for the no-duration item; add minute and day mapping cases.
- No runtime behavior change in the store yet; build + existing tests pass.

## Notes

Convert at the translation boundary (`formatTask.ts` / `toChangeSet`) so Todoist's wire shape never reaches the store (ADR 0003: adapter is pure network+translation).

## Comments

- Resolved on integration branch `feat/duration-sync` (tip eff27d5), merged via its own worktree branch. All acceptance criteria met; adapter/hook/util seam tests green.
