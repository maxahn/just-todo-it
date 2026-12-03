import { getBreakdownProgress } from "../getBreakdownProgress";

// `getBreakdownProgress` is the pure seam behind the today-list progress chip
// (spec User Story 21): completed/total from a parent task's subtasks. Only the
// `isCompleted` flag matters, so tests pass the minimal row shape.
const subtask = (isCompleted: boolean) => ({ isCompleted });

describe("getBreakdownProgress", () => {
  test("no subtasks means no breakdown (total 0)", () => {
    expect(getBreakdownProgress([])).toEqual({ completed: 0, total: 0 });
  });

  test("counts completed vs. total", () => {
    const subtasks = [
      subtask(true),
      subtask(true),
      subtask(false),
      subtask(false),
    ];
    expect(getBreakdownProgress(subtasks)).toEqual({ completed: 2, total: 4 });
  });

  test("none completed", () => {
    expect(getBreakdownProgress([subtask(false), subtask(false)])).toEqual({
      completed: 0,
      total: 2,
    });
  });

  test("all completed", () => {
    expect(getBreakdownProgress([subtask(true), subtask(true)])).toEqual({
      completed: 2,
      total: 2,
    });
  });
});
