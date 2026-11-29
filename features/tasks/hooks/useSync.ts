import { useEffect, useRef } from "react";
import { useStore, useValue } from "tinybase/ui-react";
import { TASK_TABLE_ID } from "@/store";
import { remoteSource } from "@/features/tasks/remote";
import { fetchAndSync } from "../utils/fetchAndSync";

/**
 * Sync module. Inbound fetch-and-replace through the Remote Source (ADR 0002).
 * `isSyncing` is a shared TinyBase value so every screen that triggers or
 * observes a sync stays in step. Plain hook over TinyBase — no provider.
 */
export function useSync() {
  const store = useStore();
  const isSyncing = useValue("isSyncing") as boolean;

  const sync = () =>
    fetchAndSync(
      async () => {
        const rows = await remoteSource.fetchTasks();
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
