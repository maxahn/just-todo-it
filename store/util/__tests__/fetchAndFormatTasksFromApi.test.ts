import { fetchAndFormatTasksFromApi } from "../fetchAndFormatTasksFromApi";
import { authenticatedFetch } from "@/features/authentication/util/authenticatedFetch";
import type { TodoistTask } from "@/features/tasks/types";

jest.mock("@/features/authentication/util/authenticatedFetch");
const mockAuthFetch = authenticatedFetch as jest.MockedFunction<
  typeof authenticatedFetch
>;

beforeEach(() => {
  jest.clearAllMocks();
});

const SAMPLE_TASK: TodoistTask = {
  id: "123",
  creator_id: "user1",
  created_at: "2025-01-01T00:00:00.000Z",
  assignee_id: null,
  assigner_id: null,
  comment_count: 2,
  is_completed: false,
  content: "Test task",
  description: "A description",
  due: {
    date: "2025-03-15",
    is_recurring: true,
    timezone: "America/New_York",
  },
  deadline: null,
  labels: ["work"],
  order: 99,
  priority: 3,
  project_id: "proj1",
  section_id: "sec1",
  parent_id: null,
  url: "https://todoist.com/task/123",
};

test("formats TodoistTask to Task and builds table keyed by id", async () => {
  mockAuthFetch.mockResolvedValueOnce([SAMPLE_TASK]);

  const result = await fetchAndFormatTasksFromApi();

  expect(result["123"]).toEqual(
    expect.objectContaining({
      id: "123",
      content: "Test task",
      description: "A description",
      isCompleted: false,
      dueDate: "2025-03-15",
      dueIsRecurring: true,
      dueTimezone: "America/New_York",
      priority: 3,
      createdAt: "2025-01-01T00:00:00.000Z",
      projectId: "proj1",
      sectionId: "sec1",
      parentId: undefined,
      assigneeId: undefined,
      assignerId: undefined,
      commentCount: 2,
      url: "https://todoist.com/task/123",
    }),
  );
});

test("order is overwritten to array index", async () => {
  const task2: TodoistTask = { ...SAMPLE_TASK, id: "456", order: 50 };
  mockAuthFetch.mockResolvedValueOnce([SAMPLE_TASK, task2]);

  const result = await fetchAndFormatTasksFromApi();

  expect(result["123"].order).toBe(0);
  expect(result["456"].order).toBe(1);
});

test("null due produces undefined dueDate and false dueIsRecurring", async () => {
  const noDue: TodoistTask = { ...SAMPLE_TASK, id: "789", due: null };
  mockAuthFetch.mockResolvedValueOnce([noDue]);

  const result = await fetchAndFormatTasksFromApi();

  expect(result["789"].dueDate).toBeUndefined();
  expect(result["789"].dueIsRecurring).toBe(false);
});

test("null section_id and parent_id map to undefined", async () => {
  mockAuthFetch.mockResolvedValueOnce([SAMPLE_TASK]);

  const result = await fetchAndFormatTasksFromApi();

  expect(result["123"].parentId).toBeUndefined();
});

test("empty API response returns empty table", async () => {
  mockAuthFetch.mockResolvedValueOnce(undefined);

  const result = await fetchAndFormatTasksFromApi();

  expect(result).toEqual({});
});

test("sort function is applied before formatting", async () => {
  const taskA: TodoistTask = { ...SAMPLE_TASK, id: "a", content: "A" };
  const taskB: TodoistTask = { ...SAMPLE_TASK, id: "b", content: "B" };
  mockAuthFetch.mockResolvedValueOnce([taskA, taskB]);

  const reverseSort = (tasks: TodoistTask[]) => [...tasks].reverse();
  const result = await fetchAndFormatTasksFromApi(reverseSort);

  expect(result["b"].order).toBe(0);
  expect(result["a"].order).toBe(1);
});

test("calls authenticatedFetch with /tasks path", async () => {
  mockAuthFetch.mockResolvedValueOnce([]);

  await fetchAndFormatTasksFromApi();

  expect(mockAuthFetch).toHaveBeenCalledWith("/tasks");
});
