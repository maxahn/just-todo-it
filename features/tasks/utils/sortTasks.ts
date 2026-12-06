import { isAfter } from "date-fns";
import { Task } from "../types";

/**
 * Compare two Todoist priorities (4 = highest). Returns a consistent comparator
 * result: `0` when equal, negative when `a` outranks `b`, positive otherwise —
 * so equal elements never claim a strict order in either direction.
 */
function comparePriorityDesc(a: number, b: number): number {
  if (a === b) return 0;
  return a > b ? -1 : 1;
}

/**
 * Comparator over the STORED `Task` shape (reads `dueDate` and `priority`),
 * for sorting incomplete tasks at read time: due-dated tasks before undated
 * ones; earlier due date first; higher priority (Todoist 4 = highest) as the
 * tiebreak; both undated -> higher priority first.
 */
export function compareTasksByDueDateAndPriority(
  a: Pick<Task, "dueDate" | "priority">,
  b: Pick<Task, "dueDate" | "priority">,
): number {
  const aDue = a.dueDate;
  const bDue = b.dueDate;
  // If both don't have a due date, sort by priority
  if (!aDue && !bDue) {
    return comparePriorityDesc(a.priority, b.priority);
  }
  // If one has a due date and the other doesn't, sort the dated one first
  if (aDue && !bDue) {
    return -1;
  } else if (!aDue && bDue) {
    return 1;
  }
  // If both have due dates, sort by due date, tie-break on priority
  if (aDue && bDue) {
    if (aDue === bDue) {
      return comparePriorityDesc(a.priority, b.priority);
    }
    return isAfter(bDue, aDue) ? -1 : 1;
  }
  return -1;
}
