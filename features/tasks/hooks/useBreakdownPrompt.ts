import { useCallback, useState } from "react";
import { useRow, useTable, useValue } from "tinybase/ui-react";
import {
  SUBTASK_TABLE_ID,
  SUB_SESSION_TABLE_ID,
  TASK_EXTRA_TABLE_ID,
} from "@/store";
import { sumSessionsDurationTable } from "../utils/sumSessionsDurationMs";
import type { TaskExtra } from "../types";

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
  const subtasks = useTable(SUBTASK_TABLE_ID);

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
  // same figure the timer shows.
  const activeSubSessions = Object.fromEntries(
    Object.entries(subSessionsTable).filter(
      ([, subSession]) => subSession.sessionId === activeSessionId,
    ),
  );

  const estimateMinutes = taskExtra?.estimatedDuration;
  const hasEstimate = estimateMinutes !== undefined;
  const elapsedSeconds = sumSessionsDurationTable(activeSubSessions);
  const isOvertime = hasEstimate && elapsedSeconds > estimateMinutes * 60;

  const hasBreakdown = Object.values(subtasks).some(
    (subtask) => subtask.parentTaskId === activeTaskId,
  );

  const shouldPrompt =
    !!activeTaskId &&
    isOvertime &&
    !hasBreakdown &&
    !dismissedTaskIds[activeTaskId];

  return { shouldPrompt, dismiss };
}
