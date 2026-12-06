import { useMemo } from "react";
import { useStore } from "tinybase/ui-react";
import { SESSION_TABLE_ID, SUB_SESSION_TABLE_ID } from "@/store";
import {
  computeRecurringTaskStats,
  type RecurringTaskStats,
} from "../utils/computeRecurringTaskStats";
import {
  completionTimesMs,
  type RollupSession,
  type RollupSubSession,
} from "../utils/sessionRollups";

/**
 * Returns recurring-task completion stats for the given task, or null
 * when there are no completed sessions.
 *
 * Session data is read once (completed sessions don't change while viewing),
 * but the beat rate recomputes whenever `estimatedDurationMinutes` changes
 * because it flows through `computeRecurringTaskStats`. The Completion-Time
 * extraction (filter completed, newest-first, last 5, Recorded Time per
 * session) lives in the session-rollups module — this hook only adapts the
 * store tables to it and converts to seconds for `computeRecurringTaskStats`.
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

    const sessions: RollupSession[] = Object.entries(sessionsTable).map(
      ([id, row]) => ({
        id,
        taskId: row.taskId as string | undefined,
        completedAt: row.completedAt as string | undefined,
      }),
    );
    const subSessions: RollupSubSession[] = Object.entries(subSessionsTable).map(
      ([, row]) => ({
        sessionId: row.sessionId as string | undefined,
        start: row.start as string,
        end: row.end as string | undefined,
      }),
    );

    return completionTimesMs(taskId, sessions, subSessions, { limit: 5 }).map(
      (totalMs) => Math.floor(totalMs / 1000),
    );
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
