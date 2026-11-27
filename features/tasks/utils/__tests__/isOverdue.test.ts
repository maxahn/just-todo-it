import { isOverdue } from "../isOverdue";
import { addDays, subDays, startOfDay } from "date-fns";

const today = startOfDay(new Date());

test("null returns false", () => {
  expect(isOverdue(null)).toBe(false);
});

test("today is not overdue", () => {
  expect(isOverdue(today)).toBe(false);
});

// BUG #05: isAfter(dueDate, now) is true for future dates, marking them overdue.
// Yesterday works correctly by accident (isToday returns false, so !isToday is true).
// See .scratch/bugs/issues/05-inverted-overdue-check.md
test("yesterday is overdue", () => {
  expect(isOverdue(subDays(today, 1))).toBe(true);
});

test("bug #05: tomorrow is not overdue", () => {
  expect(isOverdue(addDays(today, 1))).toBe(false);
});
