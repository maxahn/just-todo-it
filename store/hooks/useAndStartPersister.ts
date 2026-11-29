import * as SQLite from "expo-sqlite";
import { createExpoSqlitePersister } from "tinybase/persisters/persister-expo-sqlite";

import { useCreatePersister } from "tinybase/ui-react";
import type { Store } from "tinybase/store";
import { backfillSessionCompletionData } from "@/store/util/backfillSessionCompletionData";

export const useAndStartPersister = (store: Store) =>
  // Persist store to Expo SQLite or local storage; load once, then auto-save.
  useCreatePersister(
    store,
    (store) =>
      createExpoSqlitePersister(store, SQLite.openDatabaseSync("todos.db")),
    [],
    async (p) => {
      const persister = await p.load();
      // isSyncing is a transient flag (shared via TinyBase since there is no
      // provider). A kill mid-sync can persist it as `true`; clear it after
      // load so a restart never shows a stuck spinner.
      persister.getStore().setValue("isSyncing", false);
      const activeSessionId =
        (persister.getStore().getValue("activeSessionId") as string) || "";
      backfillSessionCompletionData(persister.getStore(), activeSessionId);
      persister.startAutoSave();
    },
  );
