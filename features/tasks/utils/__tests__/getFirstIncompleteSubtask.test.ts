import { getFirstIncompleteSubtask } from "../getFirstIncompleteSubtask";
import type { Subtask } from "../../types";

const subtask = (overrides: Partial<Subtask> & Pick<Subtask, "id">): Subtask => ({
  parentTaskId: "t1",
  title: overrides.id,
  order: 0,
  isCompleted: false,
  ...overrides,
});

describe("getFirstIncompleteSubtask", () => {
  test("returns the first incomplete subtask by order", () => {
    const result = getFirstIncompleteSubtask([
      subtask({ id: "a", order: 0, isCompleted: true }),
      subtask({ id: "b", order: 1, isCompleted: false }),
      subtask({ id: "c", order: 2, isCompleted: false }),
    ]);
    expect(result?.id).toBe("b");
  });

  test("selects by order regardless of array order", () => {
    const result = getFirstIncompleteSubtask([
      subtask({ id: "c", order: 2, isCompleted: false }),
      subtask({ id: "a", order: 0, isCompleted: true }),
      subtask({ id: "b", order: 1, isCompleted: false }),
    ]);
    expect(result?.id).toBe("b");
  });

  test("returns undefined when all subtasks are completed", () => {
    const result = getFirstIncompleteSubtask([
      subtask({ id: "a", order: 0, isCompleted: true }),
      subtask({ id: "b", order: 1, isCompleted: true }),
    ]);
    expect(result).toBeUndefined();
  });

  test("returns undefined for an empty list", () => {
    expect(getFirstIncompleteSubtask([])).toBeUndefined();
  });
});
