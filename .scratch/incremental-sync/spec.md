# Incremental `/sync` — spec

## Problem

Inbound sync replaces the whole `tasks` table (`store.setTable`) with a full REST `/tasks` pull. A failed/offline/empty fetch wipes the task list, and the full pull is wasteful. (Only `tasks`; local tables — `tasks_extra`, `sessions`, `sub_sessions`, `distractions` — are untouched today.)

## Decision (see `docs/adr/0003-incremental-sync-upsert-merge.md`)

Sync stays **one-way**. Replace the inbound mechanism with Todoist `POST /api/v1/sync`:

- Persist a **Sync Token** (TinyBase value `syncToken`). First/recovery sync sends `"*"`; later syncs send the stored token.
- **Upsert-only merge**: upsert returned items into `tasks`; remove items flagged `is_deleted`. A sync may never clear or replace the table. A failed fetch throws, is caught, and leaves data + token intact.
- **Cascade**: deleting a task deletes its `tasks_extra` row; `sessions`/`sub_sessions`/`distractions` are preserved (immutable history).
- **Full-sync reconcile**: on a successful full sync only, delete local tasks absent from the authoritative payload. Incremental deletes by `is_deleted` only.
- **Sort moves to read time**; drop the baked-in `order = index`.
- Seam: `TaskRemoteSource.fetchTasks(): Table` → `pullChanges(sinceToken): TaskChangeSet`. Adapter is pure network+translation; token persistence + merge live in `useSync`. `closeTask` unchanged, stays outside `/sync`.
- `resource_types = ["items"]` for now.

## Known trade-off

A non-recurring task completed *outside* the app appears in `/sync` once with `checked=true` (upserted → filtered out), then stops appearing. If that one sync is missed it shows stale-incomplete until the next full resync. Accepted under one-way scope.

## Out of scope

Outbound mutation queue / offline write engine (deferred, ADR 0002 trigger). Syncing projects/sections/labels.

## Tickets

1. `01` — `syncToken` value + changeset types
2. `02` — `pullChanges` adapter over `/sync` (seam change; extract `formatTask`)
3. `03` — Merge + token persistence in `useSync`
4. `04` — Full-sync reconcile-by-absence + recovery triggers
5. `05` — Read-time sort; drop baked-in `order`
6. `06` — Tests (adapter, merge, reconcile, sort)
7. `07` — Retire dead code + update reference docs
