# Data flow: inbound sync & task reads

Reference for how Todoist task data moves through the app after the incremental-`/sync`
refactor. One-way, upsert-only, offline-safe. See ADR
[0002](./adr/0002-one-way-sync-behind-remote-source-seam.md) (the Remote Source seam) and
[0003](./adr/0003-incremental-sync-upsert-merge.md) (incremental merge + sync token) for the
decisions behind it.

## Overview (ASCII)

```
                 Todoist  POST /api/v1/sync
                        ▲            │ { items[], sync_token, full_sync }
        sync_token =    │            ▼
        token or "*"    │   ┌──────────────────────────┐
                        └───│ TodoistRemoteSource        │  pure network + translation
                            │   .pullChanges(sinceToken) │  (no TinyBase, no persistence)
                            └──────────┬─────────────────┘
                                       │ TaskChangeSet { changes[], nextToken, isFullSync }
                                       ▼
   useSync.sync() ── fetchAndSync(isSyncing on/off) ──►  applyChangeSet(store, changeset)
                                       │  ONE store.transaction:
                                       │    • upsert changed rows              (setRow)
                                       │    • cascade-delete isDeleted         (tasks + tasks_extra)
                                       │    • if isFullSync: prune rows absent from payload
                                       │    • persist syncToken = nextToken    (same txn, last)
                                       ▼
                        TinyBase (MergeableStore → SQLite)
                        tasks · tasks_extra · sessions · sub_sessions · distractions
                                       │
          useSortedIncompleteTasks ◄───┘  read-time JS sort by (dueDate, priority)
```

## Inbound pipeline (Mermaid)

```mermaid
flowchart TD
    subgraph trigger["Triggers"]
      M["useSyncOnMount — once at startup"]
      S["screens call sync() manually"]
    end
    M --> SY
    S --> SY

    SY["useSync.sync()\nread syncToken value\n(token or null)"] --> FA

    FA["fetchAndSync wrapper\nisSyncing = true … finally false"] --> PC

    PC["remoteSource.pullChanges(sinceToken)\nsends sync_token = token or star\nform-urlencoded, resource_types = items"]

    PC -->|"HttpError 4xx = stale token"| RETRY["retry once with star\nisFullSync = true"]
    PC -->|"network reject (not HttpError)"| THROW["throw: nothing written\nlast-good data + token preserved"]
    PC -->|"ok"| MAP
    RETRY --> MAP

    MAP["toChangeSet: items into TaskChange list\nformatTask(item), isDeleted = is_deleted === true"] --> U

    subgraph txn["applyChangeSet — single store.transaction"]
      direction TB
      U["upsert changed rows (setRow)"] --> D["isDeleted: cascadeDeleteTask\n(tasks + tasks_extra)"]
      D --> R{"isFullSync?"}
      R -->|"yes"| P["prune tasks rows whose id\nis absent from payload\n(cascade tasks_extra)"]
      R -->|"no"| K["keep absent rows\n(delete only via is_deleted)"]
      P --> T["setValue(syncToken, nextToken)"]
      K --> T
    end
    T --> STORE[("TinyBase into SQLite")]
```

## Token lifecycle

```mermaid
sequenceDiagram
    participant App as useSync
    participant Src as TodoistRemoteSource
    participant TD as Todoist /sync
    participant Store as TinyBase

    Note over App,Store: First run — syncToken is "" → null
    App->>Src: pullChanges(null)
    Src->>TD: sync_token="*"  (full sync)
    TD-->>Src: items[] + sync_token + full_sync=true
    Src-->>App: TaskChangeSet(isFullSync=true)
    App->>Store: upsert + reconcile-by-absence + persist token (one txn)

    Note over App,Store: Steady state — stored token
    App->>Src: pullChanges("<token>")
    Src->>TD: sync_token="<token>"  (incremental)
    TD-->>Src: only changes (+ is_deleted tombstones)
    Src-->>App: TaskChangeSet(isFullSync=false)
    App->>Store: upsert + delete tombstones + persist token (absent ids kept)

    Note over App,Store: Stale token — server rejects
    App->>Src: pullChanges("<stale>")
    Src->>TD: sync_token="<stale>"
    TD-->>Src: HTTP 4xx
    Src->>TD: retry sync_token="*"  (transparent)
    TD-->>Src: full snapshot
    Src-->>App: TaskChangeSet(isFullSync=true) → reconcile converges

    Note over App,Store: Account switch — saveAuthTokenAndResetSync
    App->>Store: setValue(syncToken, "") after successful setAuthToken
    Note right of Store: next sync() sends "*" → fresh full sync
```

## Why each edge matters

- **`token || null` selects full vs incremental.** Empty stored token → `null` → the adapter
  sends `"*"`. The decision is data-driven, not a flag to remember.
  (`features/tasks/hooks/useSync.ts`, `TodoistRemoteSource.pullChanges`.)
- **The adapter is pure network + translation.** `pullChanges` holds no TinyBase and persists
  nothing; token persistence and the merge live in `useSync`. This keeps the seam swappable and
  Todoist's wire format out of the store (ADR 0002/0001).
  (`features/tasks/remote/TodoistRemoteSource.ts`, `store/util/formatTask.ts`.)
- **Recovery lives in the adapter, keyed on `HttpError`.** Only a 4xx counts as a stale token
  (one transparent `"*"` retry, returned as `isFullSync: true`); a network `fetch` rejection is
  *not* an `HttpError`, so it propagates. That propagation is the offline guarantee: the throw
  happens **before** `applyChangeSet`, so nothing is written.
  (`isTokenRejection` in `TodoistRemoteSource.ts`; `HttpError` in
  `features/authentication/util/authenticatedFetch.ts`.)
- **Merge + token persist are one transaction.** `setValue("syncToken", …)` is the last line
  inside the same `store.transaction`, so the token can never get ahead of the data it describes.
  No code path calls `store.setTable` — a sync may never clear or wholesale-replace the table.
  (`applyChangeSet` in `useSync.ts`.)
- **Delete cascades to `tasks_extra`, never to history.** `cascadeDeleteTask` drops the `tasks`
  row and its `tasks_extra` (live metadata that dies with the task) but leaves
  `sessions` / `sub_sessions` / `distractions` intact (immutable work history the recurring-stats
  features depend on). (`useSync.ts`.)
- **Delete-by-absence happens only on a full sync.** The `isFullSync` branch prunes local rows
  absent from the authoritative payload (`presentIds` excludes `is_deleted` items). Incremental
  syncs keep absent rows — absence just means "unchanged". An empty full sync (a genuinely empty
  account) correctly empties the table; that is a *successful* response, not the caught-error path.
  (`applyChangeSet` in `useSync.ts`.)

## Outbound (unchanged, deliberately minimal)

The only thing pushed back is task completion: `useSession().complete()` →
`remoteSource.closeTask(id)` → `POST /tasks/{id}/close` (REST, **not** `/sync`). Content, priority
and due-date edits still do not sync back — the outbound mutation queue remains deferred under ADR
0002's trigger.

## Read path

`useSortedIncompleteTasks` (`store/hooks/queries/useTasks.tsx`) sorts incomplete rows in JS by
`(dueDate, priority)` over a reactive `useResultTable`, so order recomputes on any row change with
no sync round-trip. The sort runs in JS because `useResultSortedRowIds` can only order by a single
column, which cannot express due-date + priority. The `order` column is no longer written by sync
(it survives in the schema only for the summary debug viewer).

## Known trade-off: stale completion

A non-recurring task completed *outside* the app arrives in one sync with `checked = true` and is
**upserted** (not deleted); the list query hides it via `where("isCompleted", false)`. It then
stops appearing in subsequent payloads. If that one sync is missed, the row lingers locally as
stale-incomplete until the next full resync reconciles it away. Accepted under one-way scope
(ADR 0003).
