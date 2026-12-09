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

type DateFilter = "today" | "3days" | "1week";

function isDueInRange(dueDate: string | undefined, filter: DateFilter): boolean {
  if (!dueDate) return false;
  const parsed = parseFromDateString(dueDate);
  const today = startOfDay(new Date());

  if (isBefore(parsed, today)) return filter === "today";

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
  const sessions = useTable(SESSION_TABLE_ID);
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

    // Total recorded time today: sum all sub-sessions that overlap with today
    let totalRecordedSeconds = 0;
    const todayStart = startOfDay(new Date());
    const todayEnd = endOfDay(new Date());

    // Find sessions that completed today or are still active
    const todaySessionIds = new Set<string>();
    for (const id in sessions) {
      const session = sessions[id];
      if (session.completedAt) {
        const completedAt = parseISO(session.completedAt as string);
        if (isToday(completedAt)) todaySessionIds.add(id);
      }
      if (session.cancelledAt) {
        const cancelledAt = parseISO(session.cancelledAt as string);
        if (isToday(cancelledAt)) todaySessionIds.add(id);
      }
    }

    for (const id in subSessions) {
      const sub = subSessions[id];
      if (!sub.start) continue;
      const start = parseISO(sub.start as string);
      if (isBefore(start, todayStart) && !sub.end) {
        // Active session that started before today — count from today start
      }
      if (isBefore(start, todayEnd)) {
        const end = sub.end ? parseISO(sub.end as string) : new Date();
        const effectiveStart = isBefore(start, todayStart) ? todayStart : start;
        const effectiveEnd = isBefore(end, todayEnd) ? end : todayEnd;
        const ms = effectiveEnd.getTime() - effectiveStart.getTime();
        if (ms > 0) totalRecordedSeconds += ms / 1000;
      }
    }

    return {
      tasksDueToday,
      tasksWithEstimates,
      totalEstimatedMinutes,
      totalRecordedSeconds: Math.floor(totalRecordedSeconds),
    };
  }, [tasks, taskExtras, sessions, subSessions]);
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
    const taskSessionIds = new Set<string>();
    for (const id in sessions) {
      if (sessions[id].taskId !== taskId) continue;
      const occurrenceDate =
        (sessions[id].occurrenceDate as string | undefined) ?? "";
      if (occurrenceDate !== taskDueDate) continue;
      taskSessionIds.add(id);
    }

    let totalSeconds = 0;
    for (const id in subSessions) {
      const sub = subSessions[id];
      if (!taskSessionIds.has(sub.sessionId as string)) continue;
      if (!sub.start) continue;
      const start = parseISO(sub.start as string);
      const end = sub.end ? parseISO(sub.end as string) : new Date();
      totalSeconds += (end.getTime() - start.getTime()) / 1000;
    }
    return Math.floor(totalSeconds);
  }, [subSessions, sessions, taskDueDate, taskId]);
}
