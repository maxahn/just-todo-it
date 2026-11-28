import type { Priority } from "../types";

export function getPriorityBorderClass(priority: Priority): string {
  switch (priority) {
    case 1:
      return "border-transparent";
    case 2:
      return "border-info-500";
    case 3:
      return "border-warning-500";
    case 4:
      return "border-error-500";
    default:
      return "border-transparent";
  }
}
