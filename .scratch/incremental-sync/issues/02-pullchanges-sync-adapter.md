Status: resolved
Blocked by: 01

# `pullChanges` adapter over `POST /api/v1/sync`

## What

Replace the `fetchTasks(): Table` seam method with `pullChanges(sinceToken): TaskChangeSet`, implemented against Todoist's `/sync` endpoint. The adapter does network + translation only — no TinyBase, no token persistence.

## Where

- `features/tasks/remote/TaskRemoteSource.ts` — change the interface:
  ```ts
  pullChanges(sinceToken: string | null): Promise<TaskChangeSet>;
  closeTask(id: string): Promise<void>; // unchanged
  ```
  Remove `fetchTasks`.
- `store/util/formatTask.ts` (new) — extract the existing `formatTask(task: TodoistTask): Task` out of `fetchAndFormatTasksFromApi.ts` into its own module so both the old path (until retired in `07`) and `pullChanges` can import it. Extend it to read `is_deleted`/`checked` from the sync item shape.
- `features/tasks/remote/TodoistRemoteSource.ts` — implement `pullChanges`:
  - `POST /api/v1/sync` via `authenticatedPost`, body `application/x-www-form-urlencoded` with `sync_token` (the passed token, or `"*"` when null/empty), `resource_types=["items"]` (JSON-array string).
  - Map response `items[]` → `TaskChange[]`: `{ task: formatTask(item), isDeleted: item.is_deleted === true }`.
  - Return `{ changes, nextToken: response.sync_token, isFullSync: response.full_sync === true }`.
  - **Token rejection recovery**: if the server rejects the token (invalid/expired), transparently retry once with `sync_token="*"` and return that result with `isFullSync: true`. Distinguish this from a network error, which must propagate (so the caller keeps last-good state).
- `features/tasks/types.ts` — add the `/sync` item fields used (`is_deleted`, `checked`/`completed_at`) to the Todoist item type if not already present.

## Acceptance criteria

- `TaskRemoteSource` exposes `pullChanges`, not `fetchTasks`.
- `pullChanges(null)` sends `sync_token="*"`; `pullChanges("abc")` sends `sync_token="abc"`.
- Body is form-urlencoded with `resource_types` as a JSON-array string (not JSON body).
- Deleted items come back as `TaskChange` with `isDeleted: true`.
- An invalid-token response triggers a single `"*"` retry and `isFullSync: true`; a network failure rejects.
- `formatTask` lives in its own module and is unit-testable.

## Notes

Same base URL/auth as today (`authenticatedFetch` already targets `https://api.todoist.com/api/v1`). Do not route completion through `/sync` commands — `closeTask` stays a direct POST (one-way scope).

## Comments

- 2026-11-29 — Resolved in 30f5258: `pullChanges` `/sync` adapter, `formatTask` extracted, `HttpError` discriminator for token-rejection vs network failure. Later simplified to `SyncItem`-only input (1850103, code-review).
