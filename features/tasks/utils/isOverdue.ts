import { isAfter } from "date-fns/isAfter";
import { isToday } from "date-fns";

export function isOverdue(dueDate: Date | null): boolean {
  if (!dueDate) return false;
  return isAfter(dueDate, new Date().setHours(0, 0, 0, 0)) || !isToday(dueDate);
}
