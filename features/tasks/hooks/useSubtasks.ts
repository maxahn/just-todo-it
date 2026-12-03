import { useTable } from "tinybase/ui-react";
import { SUBTASK_TABLE_ID } from "@/store";
import type { Subtask } from "../types";
import { rowToSubtask } from "../utils/rowToSubtask";

/**
 * Reactive selector for a task's subtasks — the one live read of the `subtasks`
 * table, shared by every consumer that needs to reflect a breakdown as it
 * changes (`TaskTimer`, `TaskListItem`, `SubtaskList`, `useBreakdownPrompt`).
 * Replaces the hand-rolled `Object.values(table).filter(...)` that was copied
 * across those call sites.
 *
 * Returns the parent's subtasks in `order` (via the shared {@link rowToSubtask}
 * mapper) plus the derived `hasBreakdown` flag and completed/incomplete counts
 * those consumers gate UI on. Mutation still goes through `useBreakdown`; this
 * is read-only and consistent with `useBreakdown().getSubtasks`.
 *
 * Full word `subtask` throughout — distinct from `subSession`.
 */
export function useSubtasks(taskId: string): {
  subtasks: Subtask[];
  hasBreakdown: boolean;
  completedCount: number;
  incompleteCount: number;
} {
  const subtasksTable = useTable(SUBTASK_TABLE_ID);
  const subtasks = Object.entries(subtasksTable)
    .filter(([, row]) => row.parentTaskId === taskId)
    .map(([id, row]) => rowToSubtask(id, row))
    .sort((a, b) => a.order - b.order);

  const completedCount = subtasks.filter((s) => s.isCompleted).length;

  return {
    subtasks,
    hasBreakdown: subtasks.length > 0,
    completedCount,
    incompleteCount: subtasks.length - completedCount,
  };
}
