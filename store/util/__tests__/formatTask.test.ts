import { formatTask } from "../formatTask";
import type { SyncItem } from "@/features/tasks/types";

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
  responsible_uid: "assignee1",
  assigned_by_uid: "assigner1",
};

test("formats a /sync item into the local Task shape", () => {
  expect(formatTask(SYNC_ITEM)).toEqual({
    id: "456",
    content: "Sync task",
    description: "From /sync",
    isCompleted: true,
    dueDate: "2025-04-20",
    dueIsRecurring: false,
    dueTimezone: "Europe/London",
    priority: 2,
    url: "https://app.todoist.com/app/task/456",
    createdAt: "2025-02-01T00:00:00.000Z",
    projectId: "proj2",
    sectionId: undefined,
    parentId: "parent9",
    order: 4,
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
  const noDue: SyncItem = { ...SYNC_ITEM, due: null };
  const result = formatTask(noDue);
  expect(result.dueDate).toBeUndefined();
  expect(result.dueIsRecurring).toBe(false);
});

test("null section_id and parent_id map to undefined", () => {
  const nullRefs: SyncItem = { ...SYNC_ITEM, section_id: null, parent_id: null };
  const result = formatTask(nullRefs);
  expect(result.sectionId).toBeUndefined();
  expect(result.parentId).toBeUndefined();
});
