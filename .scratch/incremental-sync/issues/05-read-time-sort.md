Status: resolved
Blocked by: 02

# Read-time sort; drop the baked-in `order`

## What

Move the due-date + priority sort out of fetch time (where it was written as `order = index`) to read time, computed from stored task fields. An incremental batch can't carry a correct global order, so the persisted-index approach can't survive.

## Where

- `features/tasks/utils/sortTasks.ts` — add a comparator over the **stored** `Task` shape (reads `dueDate: string` and `priority: number`) rather than the raw `TodoistTask` shape (`due.date`). Keep the existing `TodoistTask` version only if still needed elsewhere; otherwise replace it. Preserve current ordering semantics (due-dated before undated; earlier due first; higher priority as tiebreak).
- `store/hooks/queries/useTasks.tsx` — change `useSortedIncompleteTasks` to sort in JS with the comparator instead of `useResultSortedRowIds(queryId, "order", false)`. Read the incomplete task rows (e.g. via the result table / `useResultTable`) and return sorted ids.
- `store/queries.ts` and `useTasks.tsx` query def — remove the now-unused `select("order")` if nothing else reads it.
- `store/index.ts` — the `order` column can stay in the schema (harmless) or be removed; note it is no longer written by sync.

## Acceptance criteria

- The task list renders in the same due-date + priority order as before, with no dependency on a persisted `order` index.
- Nothing writes `order = index` during sync (that write lived in `fetchAndFormatTasksFromApi`, retired in `07`).
- Re-sorting happens reactively as task rows change (add/complete/delete), without a sync round-trip.

## Notes

Clears the "Task sort happens during API sync" tech-debt item in `docs/CLAUDE.md` (Known WIP).

## Comments

- 2026-11-29 — Resolved in e704980: read-time due+priority sort over stored `Task` shape in `useSortedIncompleteTasks` (JS sort over `useResultTable`, reactive); dropped `select("order")`; `order` column kept (summary debug viewer).
