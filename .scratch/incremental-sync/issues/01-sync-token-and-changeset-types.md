Status: resolved

# `syncToken` value + changeset types

## What

Add the foundation the rest of the refactor builds on: a persisted Sync Token value and the types the new seam returns.

## Where

- `store/index.ts` — add `syncToken` to the values schema: `syncToken: { type: "string", default: "" }` (empty string means "no token yet → full sync").
- `features/tasks/remote/TaskRemoteSource.ts` (or a sibling `types.ts` in `remote/`) — add:
  ```ts
  export type TaskChange = { task: Task; isDeleted: boolean };
  export type TaskChangeSet = {
    changes: TaskChange[];
    nextToken: string;
    isFullSync: boolean;
  };
  ```
  (`Task` is the existing formatted type from `features/tasks/types.ts`.)

## Acceptance criteria

- `syncToken` exists in the values schema with default `""`.
- `TaskChange` / `TaskChangeSet` types are exported and importable from the `remote` module.
- No behavior change yet; app builds and existing tests pass.

## Notes

`syncToken` is deliberately a TinyBase value (not secure-store): it is not a secret, and keeping it in the same store/SQLite as `tasks` makes token-and-data updates atomic. See GLOSSARY "Sync Token".

## Comments

- 2026-11-29 — Resolved on integration branch `feat/incremental-sync`. Implemented in 9a2df5a: `syncToken` value + `TaskChange`/`TaskChangeSet` types.
