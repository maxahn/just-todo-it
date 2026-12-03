import type { Row } from "tinybase/store";
import { rowToSubtask } from "../rowToSubtask";

describe("rowToSubtask", () => {
  test("maps a full subtask row to a Subtask", () => {
    const row: Row = {
      parentTaskId: "t1",
      title: "Part 1",
      order: 0,
      estimatedDuration: 15,
      isCompleted: true,
    };
    expect(rowToSubtask("s1", row)).toEqual({
      id: "s1",
      parentTaskId: "t1",
      title: "Part 1",
      order: 0,
      estimatedDuration: 15,
      isCompleted: true,
    });
  });

  test("omits estimatedDuration when the cell is absent", () => {
    const row: Row = {
      parentTaskId: "t1",
      title: "Part 2",
      order: 1,
      isCompleted: false,
    };
    const result = rowToSubtask("s2", row);
    expect(result).toEqual({
      id: "s2",
      parentTaskId: "t1",
      title: "Part 2",
      order: 1,
      isCompleted: false,
    });
    expect("estimatedDuration" in result).toBe(false);
  });

  test("coerces a falsy/absent isCompleted cell to false", () => {
    const row: Row = { parentTaskId: "t1", title: "Part 3", order: 2 };
    expect(rowToSubtask("s3", row).isCompleted).toBe(false);
  });
});
