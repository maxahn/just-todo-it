import { getNextTaskId } from "../getNextTaskId";

const tasks = ["task-a", "task-b", "task-c"];

test("offset 0 returns first task", () => {
  expect(getNextTaskId(tasks, 0)).toBe("task-a");
});

test("offset 1 returns second task", () => {
  expect(getNextTaskId(tasks, 1)).toBe("task-b");
});

test("offset beyond length returns undefined", () => {
  expect(getNextTaskId(tasks, 10)).toBeUndefined();
});

test("empty array returns undefined", () => {
  expect(getNextTaskId([], 0)).toBeUndefined();
});
