import type { Store } from "tinybase/store";
import {
  SESSION_TABLE_ID,
  SUB_SESSION_TABLE_ID,
  TASK_EXTRA_TABLE_ID,
} from "@/store";

/**
 * Build a Session completion partial-row. Snapshots the estimate as-is: when
 * the task has no estimate the `estimatedDuration` cell is omitted entirely,
 * never written as a fabricated default. Single source for this shape, shared
 * by live completion (`useSession.complete`) and the backfill below.
 */
export function buildSessionCompletionUpdate(
  completedAt: string,
  estimatedDuration: number | undefined,
): { completedAt: string; estimatedDuration?: number } {
  const update: { completedAt: string; estimatedDuration?: number } = {
    completedAt,
  };
  if (estimatedDuration !== undefined) {
    update.estimatedDuration = estimatedDuration;
  }
  return update;
}

export function backfillSessionCompletionData(
  store: Store,
  activeSessionId: string,
) {
  const sessions = store.getTable(SESSION_TABLE_ID);
  const subSessions = store.getTable(SUB_SESSION_TABLE_ID);

  for (const sessionId in sessions) {
    const session = sessions[sessionId];
    // Skip if already has completedAt
    if (session.completedAt) continue;
    // Skip cancelled sessions
    if (session.cancelledAt) continue;
    // Skip active session
    if (sessionId === activeSessionId) continue;

    // Find sub-sessions for this session
    const sessionSubSessions = Object.values(subSessions).filter(
      (ss) => ss.sessionId === sessionId,
    );
    // Skip if no sub-sessions
    if (sessionSubSessions.length === 0) continue;

    // Find latest end timestamp
    let latestEnd = "";
    for (const ss of sessionSubSessions) {
      const end = ss.end as string;
      if (end && end > latestEnd) latestEnd = end;
    }
    if (!latestEnd) continue;

    // Snapshot the estimate from tasks_extra as-is. No estimate -> omit the
    // cell entirely (no fabricated default).
    const taskId = session.taskId as string;
    const estimatedDuration = store.getCell(
      TASK_EXTRA_TABLE_ID,
      taskId,
      "estimatedDuration",
    ) as number | undefined;

    store.setPartialRow(
      SESSION_TABLE_ID,
      sessionId,
      buildSessionCompletionUpdate(latestEnd, estimatedDuration),
    );
  }
}
