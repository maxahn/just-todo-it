Status: resolved
Blocked by: 01, 02

# Merge changeset + persist token in `useSync`

## What

Rewrite `useSync().sync()` to drive the incremental flow: read the stored token, pull changes, apply the upsert-only merge with the `tasks_extra` cascade, and persist the new token — all in one store transaction. This is where the Q3 invariant is enforced.

## Where

- `features/tasks/hooks/useSync.ts`:
  - Read `syncToken` value (empty string → pass `null` to `pullChanges`).
  - `const changeset = await remoteSource.pullChanges(token || null);`
  - Inside `store.transaction(() => { ... })`:
    - For each change: if `isDeleted`, `delStFromApiRow` (delete from `tasks`) **and** delete the matching `tasks_extra` row; else `setRow("tasks", task.id, task)` (upsert).
    - `setValue("syncToken", changeset.nextToken)`.
  - **Never** call `setTable`. Full-sync reconcile (delete-by-absence) is handled in ticket `04`.
  - Keep the `isSyncing` flag behaviour via `fetchAndSync` (set true/false around the whole operation). On throw, `fetchAndSync`'s `finally` clears `isSyncing`; the catch leaves `tasks` and `syncToken` untouched.
- Preserve `useSyncOnMount` as-is (it just calls `sync()` once).

## Acceptance criteria

- A successful incremental sync upserts changed rows and deletes `is_deleted` rows, leaving all other `tasks` rows intact.
- Deleting a task also removes its `tasks_extra` row; its `sessions`/`sub_sessions`/`distractions` are **not** touched.
- `syncToken` is written only on success, in the same transaction as the row writes.
- A thrown `pullChanges` (network failure) leaves `tasks`, `tasks_extra`, and `syncToken` unchanged; `isSyncing` returns to `false`.
- No code path calls `store.setTable(TASK_TABLE_ID, ...)` anymore.

## Notes

The cascade line is the concrete expression of the domain distinction in ADR 0003: `tasks_extra` is live metadata that dies with its task; a `session` is historical record that outlives it.

## Comments

- 2026-11-29 — Resolved in 6f5000d: incremental upsert/delete merge + token persistence in one transaction (`applyChangeSet`), no `setTable`. Cascade deduped into `cascadeDeleteTask` (1850103).
