import type { Row } from "tinybase/store";
import type { Subtask } from "../types";

/**
 * Map a TinyBase `subtasks` row (plus its row id) to a {@link Subtask}. The one
 * source of truth for that shape — shared by every reader of the table
 * (`useBreakdown`, `useSubtasks`, `SubtaskCompletionSummary`) so the
 * conditional-spread of the optional `estimatedDuration` cell lives once.
 *
 * `estimatedDuration` is omitted (not written as `undefined`) when the cell is
 * absent, matching "absent means no estimate". `isCompleted` is coerced to a
 * boolean so a missing cell reads as `false`.
 */
export function rowToSubtask(id: string, row: Row): Subtask {
  return {
    id,
    parentTaskId: row.parentTaskId as string,
    title: row.title as string,
    order: row.order as number,
    ...(row.estimatedDuration !== undefined
      ? { estimatedDuration: row.estimatedDuration as number }
      : {}),
    isCompleted: Boolean(row.isCompleted),
  };
}
