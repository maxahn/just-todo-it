/**
 * Completed-vs-total progress of a task's breakdown, for the today-list chip
 * (spec User Story 21). Pure: takes the parent's subtasks (only `isCompleted`
 * matters) and returns the counts. `total === 0` means the task has no
 * breakdown, so the caller renders no chip.
 *
 * "Subtask" throughout — a breakdown child, not a Sub-Session.
 */
export function getBreakdownProgress(
  subtasks: { isCompleted: boolean }[],
): { completed: number; total: number } {
  return {
    completed: subtasks.filter((subtask) => subtask.isCompleted).length,
    total: subtasks.length,
  };
}
