import { useCallback, useState } from "react";
import { useRow, useTable, useValue } from "tinybase/ui-react";
import { SUB_SESSION_TABLE_ID, TASK_EXTRA_TABLE_ID } from "@/store";
import { durationWithin, type RollupSubSession } from "../utils/sessionRollups";
import type { TaskExtra } from "../types";
import { useSubtasks } from "./useSubtasks";

/**
 * Presentation logic for the overtime breakdown auto-prompt (spec User Story
 * 1/2). Watches the Active Task's elapsed time against its Estimated Duration
 * and signals when the task has gone overtime with no breakdown yet. Detection
 * and dismissed state only — the bottom sheet itself is ticket 05.
 *
 * Elapsed comes from the same source the timer reads: the sum of the active
 * Session's Sub-Session durations (seconds). The estimate is
 * `tasks_extra.estimatedDuration` (minutes).
 *
 * The term is Subtask throughout (distinct from Sub-Session).
 */
export function useBreakdownPrompt() {
  const activeTaskId = useValue("activeTaskId") as string;
  const activeSessionId = useValue("activeSessionId") as string;

  const taskExtra = useRow(TASK_EXTRA_TABLE_ID, activeTaskId) as TaskExtra;
  const subSessionsTable = useTable(SUB_SESSION_TABLE_ID);
  // Shared reactive selector — same source of truth as the other consumers.
  const { hasBreakdown } = useSubtasks(activeTaskId);

  // Latches dismissed task ids for the lifetime of this hook instance, so a
  // dismissed prompt never re-fires for that task this session.
  const [dismissedTaskIds, setDismissedTaskIds] = useState<
    Record<string, true>
  >({});

  const dismiss = useCallback(() => {
    if (!activeTaskId) return;
    setDismissedTaskIds((prev) => ({ ...prev, [activeTaskId]: true }));
  }, [activeTaskId]);

  // Elapsed = sum of the active Session's Sub-Session durations (seconds), the
  // same figure the timer shows — via the session-rollups module.
  const activeSubSessions: RollupSubSession[] = Object.values(subSessionsTable)
    .filter((subSession) => subSession.sessionId === activeSessionId)
    .map((row) => ({
      sessionId: row.sessionId as string | undefined,
      start: row.start as string,
      end: row.end as string | undefined,
    }));

  const estimateMinutes = taskExtra?.estimatedDuration;
  const hasEstimate = estimateMinutes !== undefined;
  const elapsedSeconds = Math.floor(durationWithin(activeSubSessions) / 1000);
  const isOvertime = hasEstimate && elapsedSeconds > estimateMinutes * 60;

  const shouldPrompt =
    !!activeTaskId &&
    isOvertime &&
    !hasBreakdown &&
    !dismissedTaskIds[activeTaskId];

  return { shouldPrompt, dismiss };
}
