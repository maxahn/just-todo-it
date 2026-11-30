# One-way sync behind an abstract Remote Source seam; offline engine deferred

**Context.** Sync is one-way: `syncTasksFromApi` fetches all Todoist tasks and replaces the local `tasks` table; the only outbound write is task completion (a direct POST). A richer bidirectional, offline-first sync engine (local writes queued and reconciled to the backend in the background) is attractive for offline use.

**Decision.** We keep one-way sync behaviorally, but route it through an abstract `TaskRemoteSource` interface (`fetchTasks`, `closeTask`) with `TodoistRemoteSource` as the sole implementation. We **defer** building the outbound mutation-queue / offline engine to its own future candidate.

**Why.** Today there are no local task mutations to push except completion, which already has a working direct path — a general outbound queue would be a queue with one message type that is already handled, i.e. building ahead of need. The seam is cheap, gives the "swap the backend" pluggability we want, and lets the engine drop in later behind a boundary that already exists.

**Trigger to revisit.** Build the engine when the app gains real local task edits (content/priority/due date) that must survive offline and reconcile back.

**Status update (ADR 0003).** The inbound robustness gap called out here — `fetchTasks` drop-and-replace wiping tasks on a failed/offline fetch — has been closed *without* building the outbound engine, by moving the inbound path to an incremental, upsert-only `/sync` merge. The outbound engine remains deferred under the trigger above; `closeTask` stays the sole direct write.
