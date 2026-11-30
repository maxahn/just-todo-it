import { useEffect, useRef } from "react";
import { useStore, useValue } from "tinybase/ui-react";
import type { Row, Table } from "tinybase/store";
import { TASK_TABLE_ID } from "@/store";
import { remoteSource } from "@/features/tasks/remote";
import { fetchAndSync } from "../utils/fetchAndSync";

/**
 * Sync module. Inbound fetch-and-replace through the Remote Source (ADR 0002).
 * `isSyncing` is a shared TinyBase value so every screen that triggers or
 * observes a sync stays in step. Plain hook over TinyBase — no provider.
 *
 * NOTE (ticket 02 shim): the Remote Source seam is now `pullChanges`, but the
 * real incremental upsert/delete merge + token persistence is ticket 03. Until
 * then this keeps the old whole-table replace behavior by requesting a full
 * sync (`null` token) and rebuilding the table from the returned changes.
 */
export function useSync() {
  const store = useStore();
  const isSyncing = useValue("isSyncing") as boolean;

  const sync = () =>
    fetchAndSync(
      async () => {
        const { changes } = await remoteSource.pullChanges(null);
        const rows: Table = changes.reduce((acc, { task, isDeleted }) => {
          if (!isDeleted) acc[task.id] = task as unknown as Row;
          return acc;
        }, {} as Table);
        store?.setTable(TASK_TABLE_ID, rows);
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
