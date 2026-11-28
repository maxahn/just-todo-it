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

function paginatedResponse(tasks: TodoistTask[], next_cursor: string | null = null) {
  return { results: tasks, next_cursor };
}

const SAMPLE_TASK: TodoistTask = {
  id: "123",
  creator_id: "user1",
  created_at: "2025-01-01T00:00:00.000Z",
  assignee_id: null,
  assigner_id: null,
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
  order: 99,
  priority: 3,
  project_id: "proj1",
  section_id: "sec1",
  parent_id: null,
};

test("formats TodoistTask to Task and builds table keyed by id", async () => {
  mockAuthFetch.mockResolvedValueOnce(paginatedResponse([SAMPLE_TASK]));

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
      url: "https://app.todoist.com/app/task/123",
    }),
  );
});

test("order is overwritten to array index", async () => {
  const task2: TodoistTask = { ...SAMPLE_TASK, id: "456", order: 50 };
  mockAuthFetch.mockResolvedValueOnce(paginatedResponse([SAMPLE_TASK, task2]));

  const result = await fetchAndFormatTasksFromApi();

  expect(result["123"].order).toBe(0);
  expect(result["456"].order).toBe(1);
});

test("null due produces undefined dueDate and false dueIsRecurring", async () => {
  const noDue: TodoistTask = { ...SAMPLE_TASK, id: "789", due: null };
  mockAuthFetch.mockResolvedValueOnce(paginatedResponse([noDue]));

  const result = await fetchAndFormatTasksFromApi();

  expect(result["789"].dueDate).toBeUndefined();
  expect(result["789"].dueIsRecurring).toBe(false);
});

test("null section_id and parent_id map to undefined", async () => {
  mockAuthFetch.mockResolvedValueOnce(paginatedResponse([SAMPLE_TASK]));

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
  mockAuthFetch.mockResolvedValueOnce(paginatedResponse([taskA, taskB]));

  const reverseSort = (tasks: TodoistTask[]) => [...tasks].reverse();
  const result = await fetchAndFormatTasksFromApi(reverseSort);

  expect(result["b"].order).toBe(0);
  expect(result["a"].order).toBe(1);
});

test("calls authenticatedFetch with paginated /tasks path", async () => {
  mockAuthFetch.mockResolvedValueOnce(paginatedResponse([]));

  await fetchAndFormatTasksFromApi();

  expect(mockAuthFetch).toHaveBeenCalledWith("/tasks?limit=200");
});

test("follows pagination cursor across multiple pages", async () => {
  const task1: TodoistTask = { ...SAMPLE_TASK, id: "1" };
  const task2: TodoistTask = { ...SAMPLE_TASK, id: "2" };
  mockAuthFetch
    .mockResolvedValueOnce(paginatedResponse([task1], "cursor_abc"))
    .mockResolvedValueOnce(paginatedResponse([task2]));

  const result = await fetchAndFormatTasksFromApi();

  expect(mockAuthFetch).toHaveBeenCalledTimes(2);
  expect(mockAuthFetch).toHaveBeenNthCalledWith(1, "/tasks?limit=200");
  expect(mockAuthFetch).toHaveBeenNthCalledWith(2, "/tasks?limit=200&cursor=cursor_abc");
  expect(result["1"]).toBeDefined();
  expect(result["2"]).toBeDefined();
  expect(result["1"].order).toBe(0);
  expect(result["2"].order).toBe(1);
});

test("non-null deadline maps to deadlineDate and deadlineLang", async () => {
  const withDeadline: TodoistTask = {
    ...SAMPLE_TASK,
    id: "dl",
    deadline: { date: "2025-03-20", lang: "en" },
  };
  mockAuthFetch.mockResolvedValueOnce(paginatedResponse([withDeadline]));

  const result = await fetchAndFormatTasksFromApi();

  expect(result["dl"].deadlineDate).toBe("2025-03-20");
  expect(result["dl"].deadlineLang).toBe("en");
});

test("rejects rather than returning a partial table when a later page fails", async () => {
  const task1: TodoistTask = { ...SAMPLE_TASK, id: "1" };
  mockAuthFetch
    .mockResolvedValueOnce(paginatedResponse([task1], "cursor_abc"))
    .mockRejectedValueOnce(new Error("Service Unavailable"));

  await expect(fetchAndFormatTasksFromApi()).rejects.toThrow(
    "Service Unavailable",
  );
  expect(mockAuthFetch).toHaveBeenCalledTimes(2);
});
