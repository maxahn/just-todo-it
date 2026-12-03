import { useEffect, useRef } from "react";
import { useStore, useValue } from "tinybase/ui-react";
import type { Row, Store } from "tinybase/store";
import { TASK_EXTRA_TABLE_ID, TASK_TABLE_ID } from "@/store";
import { remoteSource } from "@/features/tasks/remote";
import type { TaskChangeSet } from "@/features/tasks/remote/types";
import { fetchAndSync } from "../utils/fetchAndSync";

/**
 * Cascade-delete a task: remove its `tasks` row AND its `tasks_extra` row (live
 * metadata dies with its task). This is the single place the ADR-0003 cascade
 * rule lives. `sessions` / `sub_sessions` / `distractions` are immutable history
 * and are NOT touched. `subtasks` are local-only (ADR 0005) with no Todoist
 * counterpart, so the sync paths that call this — including the full-sync
 * prune-by-absence loop below — deliberately leave them untouched too; subtask
 * rows cascade only when a `tasks` row is explicitly deleted by the app.
 */
function cascadeDeleteTask(store: Store, id: string) {
  store.delRow(TASK_TABLE_ID, id);
  store.delRow(TASK_EXTRA_TABLE_ID, id);
}

/**
 * Apply an inbound {@link TaskChangeSet} to the local store with an upsert-only
 * merge (ADR 0003), persisting the new Sync Token in the SAME transaction so a
 * crash can never leave the token ahead of the data it describes.
 *
 * - Upsert: `setRow` into `tasks` (changed rows only; untouched rows survive).
 * - Delete (`isDeleted`): remove the `tasks` row AND cascade-delete its
 *   `tasks_extra` row (live metadata dies with its task). `sessions` /
 *   `sub_sessions` / `distractions` are immutable history and are NOT touched.
 *
 * This never calls `setTable`: a sync may not clear or wholesale-replace the
 * table, which is what makes "offline keeps your last-good data" a guarantee.
 */
export function applyChangeSet(store: Store, changeset: TaskChangeSet) {
  store.transaction(() => {
    for (const { task, isDeleted, estimatedDurationMinutes } of changeset.changes) {
      if (isDeleted) {
        cascadeDeleteTask(store, task.id);
      } else {
        store.setRow(TASK_TABLE_ID, task.id, task as unknown as Row);
        // Mirror Todoist's duration into the local Estimated Duration (ADR
        // 0004), in this same transaction. A number sets the estimate
        // (`setPartialRow` preserves `anxietyLevel`/`difficulty`); `null`
        // clears it; `undefined` leaves any existing estimate untouched. Never
        // `setTable` (ADR 0003 invariant).
        if (typeof estimatedDurationMinutes === "number") {
          store.setPartialRow(TASK_EXTRA_TABLE_ID, task.id, {
            estimatedDuration: estimatedDurationMinutes,
          });
        } else if (estimatedDurationMinutes === null) {
          store.delCell(TASK_EXTRA_TABLE_ID, task.id, "estimatedDuration");
        }
      }
    }

    // Full-sync reconcile-by-absence (ADR 0003): a full sync is an
    // authoritative snapshot, so any local `tasks` row the payload did not
    // mention has been deleted remotely and must be pruned (with its
    // `tasks_extra` row — same cascade as an `isDeleted` change above). This
    // runs AFTER the upsert loop so upserted ids are in `presentIds` and
    // survive. An empty full sync (a genuinely empty account) prunes every
    // local task — a successful snapshot, not an error. Incremental syncs
    // (`isFullSync === false`) NEVER delete by absence; they delete solely via
    // the `isDeleted` flag, so an absent id just means "unchanged".
    if (changeset.isFullSync) {
      const presentIds = new Set(
        changeset.changes
          .filter((change) => !change.isDeleted)
          .map((change) => change.task.id),
      );
      for (const id of store.getRowIds(TASK_TABLE_ID)) {
        if (!presentIds.has(id)) {
          cascadeDeleteTask(store, id);
        }
      }
    }

    store.setValue("syncToken", changeset.nextToken);
  });
}

/**
 * Sync module. Inbound, one-way, incremental sync through the Remote Source
 * (ADR 0002/0003). Reads the persisted `syncToken` (empty → `null`, a full
 * sync), pulls only the changes since that token, and applies the upsert-only
 * merge + token persistence atomically. A failed pull throws before anything
 * is written, so last-good `tasks` / `tasks_extra` / `syncToken` are preserved.
 *
 * `isSyncing` is a shared TinyBase value so every screen that triggers or
 * observes a sync stays in step. Plain hook over TinyBase — no provider.
 */
export function useSync() {
  const store = useStore();
  const isSyncing = useValue("isSyncing") as boolean;

  const sync = () =>
    fetchAndSync(
      async () => {
        if (!store) return;
        const token = (store.getValue("syncToken") as string) ?? "";
        const changeset = await remoteSource.pullChanges(token || null);
        applyChangeSet(store, changeset);
      },
      (v) => store?.setValue("isSyncing", v),
    );

  return { isSyncing, sync };
}

/**
 * Runs `sync()` exactly once on app start. Replaces the former provider mount
 * effect; call once from the root layout inside the TinyBase provider.
 */
export function useSyncOnMount() {
  const { sync } = useSync();
  const hasSynced = useRef(false);

  useEffect(() => {
    if (hasSynced.current) return;
    hasSynced.current = true;
    sync();
  }, []);
}
