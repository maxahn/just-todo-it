import { compareTasksByDueDateAndPriority } from "../sortTasks";
import type { Task } from "../../types";

// Minimal stored-task fixtures: the comparator only reads `dueDate` and
// `priority`, so we build the subset it depends on and assert on `content`.
type SortableTask = Pick<Task, "content" | "dueDate" | "priority">;

const task = (
  content: string,
  priority: Task["priority"],
  dueDate?: string,
): SortableTask => ({ content, priority, dueDate });

const sorted = (tasks: SortableTask[]) =>
  [...tasks]
    .sort(compareTasksByDueDateAndPriority)
    .map((t) => t.content);

describe("compareTasksByDueDateAndPriority (stored Task shape)", () => {
  test("due-dated tasks sort before undated tasks", () => {
    const undated = task("undated", 4);
    const dated = task("dated", 1, "2025-06-01");
    expect(sorted([undated, dated])).toEqual(["dated", "undated"]);
  });

  test("earlier due date sorts first", () => {
    const later = task("later", 4, "2025-06-01");
    const earlier = task("earlier", 1, "2025-01-01");
    expect(sorted([later, earlier])).toEqual(["earlier", "later"]);
  });

  test("same due date breaks ties by higher priority (Todoist 4 = highest)", () => {
    const low = task("low", 1, "2025-06-01");
    const high = task("high", 4, "2025-06-01");
    const mid = task("mid", 3, "2025-06-01");
    expect(sorted([low, high, mid])).toEqual(["high", "mid", "low"]);
  });

  test("both undated sorts by higher priority first", () => {
    const p1 = task("p1", 1);
    const p4 = task("p4", 4);
    const p2 = task("p2", 2);
    const p3 = task("p3", 3);
    expect(sorted([p1, p4, p2, p3])).toEqual(["p4", "p3", "p2", "p1"]);
  });

  test("mixed sample: due before undated, earlier-due first, priority tiebreak", () => {
    const tasks: SortableTask[] = [
      task("tomorrow-p4", 4, "2025-06-02"),
      task("undated-p1", 1),
      task("today-p4", 4, "2025-06-01"),
      task("undated-p4", 4),
      task("tomorrow-p2", 2, "2025-06-02"),
    ];
    expect(sorted(tasks)).toEqual([
      "today-p4",
      "tomorrow-p4",
      "tomorrow-p2",
      "undated-p4",
      "undated-p1",
    ]);
  });

  test("empty list sorts to empty", () => {
    expect(sorted([])).toEqual([]);
  });
});

describe("compareTasksByDueDateAndPriority consistency", () => {
  // A valid comparator must be antisymmetric: for two elements that are equal
  // on every sort key it must report equality (0) in BOTH directions. The old
  // implementation returned -1 on a `>=` tie, so compare(a,b) and compare(b,a)
  // were both negative — an inconsistent comparator that yields engine-defined
  // ordering. These pin the fix independently of how the code computes it.
  test("two tasks equal on due date and priority compare as equal both ways", () => {
    const a = task("a", 3, "2025-06-01");
    const b = task("b", 3, "2025-06-01");
    expect(compareTasksByDueDateAndPriority(a, b)).toBe(0);
    expect(compareTasksByDueDateAndPriority(b, a)).toBe(0);
  });

  test("two undated tasks of equal priority compare as equal both ways", () => {
    const a = task("a", 2);
    const b = task("b", 2);
    expect(compareTasksByDueDateAndPriority(a, b)).toBe(0);
    expect(compareTasksByDueDateAndPriority(b, a)).toBe(0);
  });
});
