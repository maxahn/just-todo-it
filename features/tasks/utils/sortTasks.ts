import { isAfter } from "date-fns";
import { Task } from "../types";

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
    return a.priority >= b.priority ? -1 : 1;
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
      return a.priority >= b.priority ? -1 : 1;
    }
    return isAfter(bDue, aDue) ? -1 : 1;
  }
  return -1;
}
