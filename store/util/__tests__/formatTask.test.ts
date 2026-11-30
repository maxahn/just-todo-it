import { formatTask } from "../formatTask";
import type { SyncItem, TodoistTask } from "@/features/tasks/types";

const REST_TASK: TodoistTask = {
  id: "123",
  creator_id: "user1",
  created_at: "2025-01-01T00:00:00.000Z",
  assignee_id: "assignee1",
  assigner_id: "assigner1",
  checked: false,
  content: "Test task",
  description: "A description",
  due: {
    date: "2025-03-15",
    is_recurring: true,
    timezone: "America/New_York",
  },
  deadline: null,
  labels: ["work"],
  order: 7,
  priority: 3,
  project_id: "proj1",
  section_id: "sec1",
  parent_id: null,
};

const SYNC_ITEM: SyncItem = {
  id: "456",
  content: "Sync task",
  description: "From /sync",
  checked: true,
  completed_at: "2025-02-02T00:00:00.000Z",
  is_deleted: false,
  added_at: "2025-02-01T00:00:00.000Z",
  child_order: 4,
  due: {
    date: "2025-04-20",
    is_recurring: false,
    timezone: "Europe/London",
  },
  deadline: null,
  priority: 2,
  project_id: "proj2",
  section_id: null,
  parent_id: "parent9",
};

test("formats a REST TodoistTask into the local Task shape", () => {
  expect(formatTask(REST_TASK)).toEqual({
    id: "123",
    content: "Test task",
    description: "A description",
    isCompleted: false,
    dueDate: "2025-03-15",
    dueIsRecurring: true,
    dueTimezone: "America/New_York",
    priority: 3,
    url: "https://app.todoist.com/app/task/123",
    createdAt: "2025-01-01T00:00:00.000Z",
    projectId: "proj1",
    sectionId: "sec1",
    parentId: undefined,
    order: 7,
    assigneeId: "assignee1",
    assignerId: "assigner1",
  });
});

test("reads createdAt from added_at on a /sync item", () => {
  expect(formatTask(SYNC_ITEM).createdAt).toBe("2025-02-01T00:00:00.000Z");
});

test("reads order from child_order on a /sync item", () => {
  expect(formatTask(SYNC_ITEM).order).toBe(4);
});

test("maps checked to isCompleted for a /sync item", () => {
  expect(formatTask(SYNC_ITEM).isCompleted).toBe(true);
});

test("null due produces undefined dueDate and false dueIsRecurring", () => {
  const noDue: TodoistTask = { ...REST_TASK, due: null };
  const result = formatTask(noDue);
  expect(result.dueDate).toBeUndefined();
  expect(result.dueIsRecurring).toBe(false);
});

test("null parent_id and section_id map to undefined", () => {
  const result = formatTask(REST_TASK);
  expect(result.parentId).toBeUndefined();

  const syncResult = formatTask(SYNC_ITEM);
  expect(syncResult.sectionId).toBeUndefined();
  expect(syncResult.parentId).toBe("parent9");
});
