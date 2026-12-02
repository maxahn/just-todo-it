import { useMemo } from "react";
import { useStore } from "tinybase/ui-react";
import { SESSION_TABLE_ID, SUB_SESSION_TABLE_ID } from "@/store";
import {
  computeRecurringTaskStats,
  type RecurringTaskStats,
} from "../utils/computeRecurringTaskStats";
import { sumSessionsDuration } from "../utils/sumSessionsDurationMs";
import type { Session, SubSession } from "../types";

/**
 * Returns recurring-task completion stats for the given task, or null
 * when there are no completed sessions.
 *
 * Session data is read once (completed sessions don't change while viewing),
 * but the beat rate recomputes whenever `estimatedDurationMinutes` changes
 * because it flows through `computeRecurringTaskStats`.
 */
export function useRecurringTaskStats(
  taskId: string,
  estimatedDurationMinutes: number | undefined,
): RecurringTaskStats | null {
  const store = useStore();

  const completionTimesSeconds = useMemo(() => {
    if (!store) return [];

    const sessionsTable = store.getTable(SESSION_TABLE_ID);
    const subSessionsTable = store.getTable(SUB_SESSION_TABLE_ID);

    // Filter to completed sessions for this task
    const completedSessions: (Session & { _rowId: string })[] = [];
    for (const rowId in sessionsTable) {
      const session = sessionsTable[rowId] as unknown as Session;
      if (session.taskId === taskId && session.completedAt) {
        completedSessions.push({ ...session, _rowId: rowId });
      }
    }

    // Sort by completedAt descending, take the 5 most recent
    completedSessions.sort((a, b) =>
      (b.completedAt ?? "").localeCompare(a.completedAt ?? ""),
    );
    const recentSessions = completedSessions.slice(0, 5);

    // For each session, sum its sub-session durations
    return recentSessions.map((session) => {
      const subSessions: SubSession[] = [];
      for (const ssId in subSessionsTable) {
        const ss = subSessionsTable[ssId] as unknown as SubSession;
        if (ss.sessionId === session._rowId && ss.end) {
          subSessions.push(ss);
        }
      }
      return sumSessionsDuration(subSessions);
    });
  }, [store, taskId]);

  return useMemo(
    () =>
      computeRecurringTaskStats(
        completionTimesSeconds,
        estimatedDurationMinutes,
      ),
    [completionTimesSeconds, estimatedDurationMinutes],
  );
}
