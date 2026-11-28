import { isBefore } from "date-fns/isBefore";
import { isToday } from "date-fns";

export function isOverdue(dueDate: Date | null): boolean {
  if (!dueDate) return false;
  return isBefore(dueDate, new Date().setHours(0, 0, 0, 0)) && !isToday(dueDate);
}
