import { SESSION_TABLE_ID, SUB_SESSION_TABLE_ID, TASK_TABLE_ID } from "@/store";
import { QUERY_ID } from "@/store/queries";
import { useEffect, useMemo } from "react";
import {
  useCell,
  useQueries,
  useResultSortedRowIds,
  useResultTable,
  useRow,
  useStore,
} from "tinybase/ui-react";

export function useActiveSessionsQuery(taskId: string) {
  const queries = useQueries();
  if (!queries)
    throw new Error("Please call within a TinyBaseProvider with queries");
  // Scope sessions to the task's current Occurrence (ADR 0006). Tasks with no
  // dueDate and Sessions with no occurrenceDate both resolve to "", so the
  // filter is a no-op for non-recurring/ad-hoc tasks.
  const dueDate = (useCell(TASK_TABLE_ID, taskId, "dueDate") as
    | string
    | undefined) ?? "";
  // Stable queryId per task — setQueryDefinition replaces in place, so a
  // changing dueDate re-registers this query under the same id (no stale
  // definitions left in the TinyBase registry).
  const queryId = useMemo(
    () => `${QUERY_ID.activeTaskSessions}_${taskId}`,
    [taskId],
  );
  useEffect(() => {
    queries.setQueryDefinition(
      queryId,
      SUB_SESSION_TABLE_ID,
      ({ select, where, join }) => {
        select(SUB_SESSION_TABLE_ID, "start");
        select(SUB_SESSION_TABLE_ID, "end");
        select(SUB_SESSION_TABLE_ID, "sessionId");
        select(SUB_SESSION_TABLE_ID, "distractionCount");
        select(SUB_SESSION_TABLE_ID, "taskCompleted");
        select(SESSION_TABLE_ID, "taskId");
        join(SESSION_TABLE_ID, "sessionId");
        where(SESSION_TABLE_ID, "taskId", taskId);
        // Predicate form: an absent occurrenceDate must compare equal to ""
        // (used by non-recurring and ad-hoc tasks) — a plain `where(…, "")`
        // would not match rows missing the cell entirely.
        where(
          (getTableCell) =>
            ((getTableCell(SESSION_TABLE_ID, "occurrenceDate") as
              | string
              | undefined) ?? "") === dueDate,
        );
      },
    );
  }, [queries, queryId, taskId, dueDate]);
  return queryId;
}

export function useActiveSubSessionsQuery(sessionId: string) {
  const queries = useQueries();
  if (!queries)
    throw new Error("Please call within a TinyBaseProvider with queries");
  const queryId = useMemo(
    () => `${QUERY_ID.activeTaskSessions}_${sessionId}`,
    [sessionId],
  );
  useEffect(() => {
    queries.setQueryDefinition(
      queryId,
      SUB_SESSION_TABLE_ID,
      ({ select, where }) => {
        select("start");
        select("end");
        select("sessionId");
        select("distractionCount");
        select("taskCompleted");
        where("sessionId", sessionId);
      },
    );
  }, [queries, queryId, sessionId]);
  return queryId;
}

export function useActiveTaskSessionsTable(taskId: string) {
  const activeTaskSessionsQueryId = useActiveSessionsQuery(taskId);
  const activeTaskSessions = useResultTable(activeTaskSessionsQueryId);
  return activeTaskSessions;
}

export function useActiveSubSessionsTable(sessionId: string) {
  const activeSubSessionsQueryId = useActiveSubSessionsQuery(sessionId);
  const activeSubSessions = useResultTable(activeSubSessionsQueryId);
  return activeSubSessions;
}

export function useActiveTaskSessionIds(taskId: string) {
  const activeTaskSessionsQueryId = useActiveSessionsQuery(taskId);
  const activeTaskSessionIds = useResultSortedRowIds(
    activeTaskSessionsQueryId,
    "start",
    false,
  );
  return activeTaskSessionIds;
}

export function useLatestActiveTaskSession(taskId: string) {
  const activeTaskSessionIds = useActiveTaskSessionIds(taskId);
  const activeTaskSession = useRow(SESSION_TABLE_ID, activeTaskSessionIds[0]);
  return activeTaskSession;
}

export function useDeleteSubSessions(sessionId: string) {
  const subSessions = useActiveSubSessionsQuery(sessionId);
  const store = useStore();
  const subSessionsTable = useResultTable(subSessions);

  function deleteSubSessions() {
    for (const subSessionId in subSessionsTable) {
      store?.delRow(SUB_SESSION_TABLE_ID, subSessionId);
    }
  }
  return deleteSubSessions;
}

export function useDeleteIncompleteSubSessions(sessionId: string) {
  const store = useStore();
  return (): boolean => {
    if (!store) return false;
    let hasCompletedSubSessions = false;
    for (const id of store.getRowIds(SUB_SESSION_TABLE_ID)) {
      if (store.getCell(SUB_SESSION_TABLE_ID, id, "sessionId") !== sessionId)
        continue;
      if (store.getCell(SUB_SESSION_TABLE_ID, id, "end")) {
        hasCompletedSubSessions = true;
      } else {
        store.delRow(SUB_SESSION_TABLE_ID, id);
      }
    }
    return hasCompletedSubSessions;
  };
}
