# Incremental `/sync` with upsert-only merge and a persisted sync token

**Context.** Inbound sync fetched the full Todoist task list over REST `/tasks` and replaced the local `tasks` table wholesale (`store.setTable`). Two problems: a failed, offline, or empty fetch resolved to an empty table and wiped the user's tasks (the inbound gap flagged in ADR 0002), and the full pull was wasteful. ADR 0002 deferred a bidirectional offline engine; the trigger for that (real local task edits) still has not fired — the app only *completes* tasks.

**Decision.** Keep sync one-way, but replace the inbound mechanism:

- Pull via `POST /api/v1/sync` with a persisted Sync Token. First sync (or recovery) sends `sync_token="*"` for a full sync; later syncs send the stored token and receive only changes.
- The token is a TinyBase value (`syncToken`), persisted atomically alongside the data it describes. Full resync is triggered by: no stored token, a server-rejected token, or an API-key/account change.
- Merge is **upsert-only**: returned items are upserted into `tasks`; items flagged `is_deleted` are removed. A sync may **never** clear or wholesale-replace the table. A failed fetch throws, is caught, and leaves last-good data and the token untouched.
- Deleting a task **cascade-deletes its `tasks_extra` row** (live metadata) but **preserves its `sessions` / `sub_sessions` / `distractions`** (immutable work history the recurring-stats features depend on).
- On a **full** sync only, local tasks absent from the authoritative payload are deleted (converging on deletions missed while the token was invalid). Incremental syncs delete solely by `is_deleted`.
- Sort (due date + priority) moves to **read time** in the query/selector; the baked-in `order = index` write during fetch is dropped, since an incremental batch cannot carry a correct global order.
- The `TaskRemoteSource` seam changes from `fetchTasks(): Table` to `pullChanges(sinceToken): TaskChangeSet` (changes, `nextToken`, `isFullSync`). The adapter stays pure network+translation; token persistence and the TinyBase merge live in `useSync`. `closeTask` is unchanged and stays outside `/sync`.

**Why.** `/sync` is incremental (efficient) and reports deletions explicitly via `is_deleted` — which a REST `/tasks` pull cannot, forcing deletion-by-absence, the very thing that made drop-and-replace dangerous. Upsert-only makes "offline means you keep what you had" a guarantee rather than a hope. Keeping the merge in `useSync` rather than the adapter preserves the swappable, testable seam (consistent with ADR 0001) and keeps Todoist's wire format out of the store.

**Consequence.** Sync state is now stateful (a token that must survive restarts and be invalidated on account change), and "delete by absence" is permitted in exactly one place (a successful full sync). A genuinely empty account correctly empties the table on full sync — this is not the failure case, which throws and is caught. The outbound mutation-queue engine remains deferred under ADR 0002's trigger.
