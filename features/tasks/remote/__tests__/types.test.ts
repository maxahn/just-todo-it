import type { TaskChange, TaskChangeSet } from "../index";
import type { Task } from "@/features/tasks/types";

const task: Task = {
  id: "1",
  createdAt: "2024-01-01T00:00:00Z",
  isCompleted: false,
  content: "Task",
  description: "",
  dueIsRecurring: false,
  order: 0,
  priority: 1,
};

test("TaskChange carries a task and a deletion flag", () => {
  const change: TaskChange = { task, isDeleted: false };
  expect(change.task.id).toBe("1");
  expect(change.isDeleted).toBe(false);
});

test("TaskChangeSet carries changes, a next token, and a full-sync flag", () => {
  const changeSet: TaskChangeSet = {
    changes: [{ task, isDeleted: true }],
    nextToken: "abc",
    isFullSync: true,
  };
  expect(changeSet.changes).toHaveLength(1);
  expect(changeSet.nextToken).toBe("abc");
  expect(changeSet.isFullSync).toBe(true);
});
