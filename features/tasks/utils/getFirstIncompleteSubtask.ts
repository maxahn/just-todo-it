import type { Subtask } from "../types";

/**
 * Pick the first incomplete subtask to work on next. The single source of truth
 * for "where should the session land?" — reused by the start path (ticket 11),
 * subtask auto-advance (ticket 08) and the task-detail entry point (ticket 13).
 *
 * Selection is by `order`, so the input is sorted defensively rather than
 * trusting call-site ordering. Returns `undefined` when there are no subtasks
 * or every subtask is already completed.
 */
export function getFirstIncompleteSubtask(
  subtasks: Subtask[],
): Subtask | undefined {
  return [...subtasks]
    .sort((a, b) => a.order - b.order)
    .find((subtask) => !subtask.isCompleted);
}
