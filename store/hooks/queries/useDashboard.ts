import { useMemo } from "react";
import { useCell, useTable } from "tinybase/ui-react";
import {
  TASK_TABLE_ID,
  TASK_EXTRA_TABLE_ID,
  SESSION_TABLE_ID,
  SUB_SESSION_TABLE_ID,
} from "@/store";
import { compareTasksByDueDateAndPriority } from "@/features/tasks/utils/sortTasks";
import { parseFromDateString } from "@/util/date/parseFromDate";
import {
  isToday,
  isBefore,
  addDays,
  startOfDay,
  endOfDay,
  parseISO,
} from "date-fns";
import type { Task, Priority } from "@/features/tasks/types";
import {
  taskMs,
  durationWithin,
  type RollupSession,
  type RollupSubSession,
} from "@/features/tasks/utils/sessionRollups";

type DateFilter = "today" | "3days" | "1week" | "all";

function isDueInRange(dueDate: string | undefined, filter: DateFilter): boolean {
  if (filter === "all") return true;
  if (!dueDate) return false;
  const parsed = parseFromDateString(dueDate);
  const today = startOfDay(new Date());

  if (isBefore(parsed, today)) return true;

  switch (filter) {
    case "today":
      return isToday(parsed);
    case "3days":
      return isBefore(parsed, addDays(today, 3));
    case "1week":
      return isBefore(parsed, addDays(today, 7));
  }
}

export function useFilteredIncompleteTasks(filter: DateFilter): string[] {
  const tasks = useTable(TASK_TABLE_ID);

  return useMemo(() => {
    const matching: { id: string; task: Pick<Task, "dueDate" | "priority"> }[] = [];
    for (const id in tasks) {
      const row = tasks[id];
      if (row.isCompleted) continue;
      if (!isDueInRange(row.dueDate as string | undefined, filter)) continue;
      matching.push({
        id,
        task: { dueDate: row.dueDate as string, priority: row.priority as Priority },
      });
    }
    return matching
      .sort((a, b) => compareTasksByDueDateAndPriority(a.task, b.task))
      .map((m) => m.id);
  }, [tasks, filter]);
}

export function useCompletedTodayTasks(): string[] {
  const sessions = useTable(SESSION_TABLE_ID);
  const tasks = useTable(TASK_TABLE_ID);

  return useMemo(() => {
    const completedTaskIds = new Set<string>();
    for (const id in sessions) {
      const session = sessions[id];
      if (!session.completedAt) continue;
      const completedAt = parseISO(session.completedAt as string);
      if (isToday(completedAt) && session.taskId) {
        completedTaskIds.add(session.taskId as string);
      }
    }
    // Also include tasks completed today without a session (e.g. marked
    // complete directly). Session-based completions are already captured above;
    // the Set dedupes any overlap.
    for (const id in tasks) {
      const task = tasks[id];
      if (!task.isCompleted || !task.completedAt) continue;
      if (isToday(parseISO(task.completedAt as string))) {
        completedTaskIds.add(id);
      }
    }
    return Array.from(completedTaskIds);
  }, [sessions, tasks]);
}

export interface TodayMetrics {
  tasksDueToday: number;
  tasksWithEstimates: number;
  totalEstimatedMinutes: number;
  totalRecordedSeconds: number;
}

export function useTodayMetrics(): TodayMetrics {
  const tasks = useTable(TASK_TABLE_ID);
  const taskExtras = useTable(TASK_EXTRA_TABLE_ID);
  const subSessions = useTable(SUB_SESSION_TABLE_ID);

  return useMemo(() => {
    let tasksDueToday = 0;
    let tasksWithEstimates = 0;
    let totalEstimatedMinutes = 0;

    const dueTodayIds: string[] = [];
    for (const id in tasks) {
      const row = tasks[id];
      if (row.isCompleted) continue;
      if (!row.dueDate) continue;
      const parsed = parseFromDateString(row.dueDate as string);
      if (isToday(parsed) || isBefore(parsed, startOfDay(new Date()))) {
        tasksDueToday++;
        dueTodayIds.push(id);
        const extra = taskExtras[id];
        if (extra?.estimatedDuration) {
          tasksWithEstimates++;
          totalEstimatedMinutes += extra.estimatedDuration as number;
        }
      }
    }

    // Total Recorded Time today: every sub-session's span clipped to today's
    // window. The clip and the running-counts-to-now rule live in the
    // session-rollups module; this hook only adapts the store rows and floors.
    const now = Date.now();
    const subSlices: RollupSubSession[] = Object.values(subSessions).map(
      (row) => ({
        sessionId: row.sessionId as string | undefined,
        start: row.start as string,
        end: row.end as string | undefined,
      }),
    );
    const totalRecordedSeconds = Math.floor(
      durationWithin(
        subSlices,
        {
          start: startOfDay(new Date(now)).getTime(),
          end: endOfDay(new Date(now)).getTime(),
        },
        now,
      ) / 1000,
    );

    return {
      tasksDueToday,
      tasksWithEstimates,
      totalEstimatedMinutes,
      totalRecordedSeconds,
    };
  }, [tasks, taskExtras, subSessions]);
}

export function useTaskTimeSpent(taskId: string): number {
  const subSessions = useTable(SUB_SESSION_TABLE_ID);
  const sessions = useTable(SESSION_TABLE_ID);
  // Scope to the task's current Occurrence (ADR 0006): a session counts only
  // if its occurrenceDate matches the task's current dueDate. Absent dueDate
  // and absent occurrenceDate both resolve to "" so the filter is a no-op
  // for non-recurring/ad-hoc tasks. Reading via useCell (not useTable) so
  // this hook only re-renders when THIS task's dueDate changes — it is
  // called per-row from TaskListItem / CompletedTodaySection.
  const taskDueDate =
    (useCell(TASK_TABLE_ID, taskId, "dueDate") as string | undefined) ?? "";

  return useMemo(() => {
    // Occurrence filter lives at the adapter edge: only sessions whose
    // occurrenceDate matches this task's current dueDate reach the pure
    // rollup helper, so taskMs stays occurrence-agnostic.
    const sessionSlices: RollupSession[] = Object.entries(sessions)
      .filter(
        ([, row]) =>
          ((row.occurrenceDate as string | undefined) ?? "") === taskDueDate,
      )
      .map(([id, row]) => ({ id, taskId: row.taskId as string | undefined }));
    const subSlices: RollupSubSession[] = Object.values(subSessions).map(
      (row) => ({
        sessionId: row.sessionId as string | undefined,
        start: row.start as string,
        end: row.end as string | undefined,
      }),
    );
    return Math.floor(taskMs(taskId, sessionSlices, subSlices) / 1000);
  }, [subSessions, sessions, taskDueDate, taskId]);
}
