Status: ready-for-agent
Blocked by: none

# Remote Source seam

Introduce the abstract `TaskRemoteSource` interface and a single Todoist
implementation. Spec §"Remote Source seam"; ADR 0002.

## Scope
- New interface `TaskRemoteSource` with:
  - `fetchTasks(): Promise<Table>` — the inbound fetch. Returns a TinyBase
    `Table` (rows keyed by task id), exactly what
    `fetchAndFormatTasksFromApi(sortByDueDateAndPriority)` returns today.
  - `closeTask(id: string): Promise<void>` — outbound completion
    (`authenticatedPost('/tasks/${id}/close')` today).
- `TodoistRemoteSource` implementing it, wrapping the existing
  `fetchAndFormatTasksFromApi` / `authenticatedPost` calls. No behavior change.
- Export a shared default instance for hooks to consume.

## Notes
- Suggested location: `features/tasks/remote/` (`TaskRemoteSource.ts` interface,
  `TodoistRemoteSource.ts` impl, `index.ts` default instance).
- Pure move/wrap. Do NOT change `syncTasksFromApi`'s drop-and-replace behavior
  here — Sync hook (05) will call `fetchTasks()` then `store.setTable`.
- `fetchTasks` returns the Task rows; the store write stays in the Sync hook so
  the source stays store-agnostic.

## Done when
- Interface + impl compile; no consumer wired yet (05 and 04 wire them).
- No new typecheck errors vs baseline.
