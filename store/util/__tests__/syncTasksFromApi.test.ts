import { createStore } from "tinybase/store";
import { syncTasksFromApi } from "../syncTasksFromApi";
import { fetchAndFormatTasksFromApi } from "../fetchAndFormatTasksFromApi";
import { SESSION_TABLE_ID, TASK_TABLE_ID } from "../../index";
import { sortByDueDateAndPriority } from "@/features/tasks/utils/sortTasks";

jest.mock("../fetchAndFormatTasksFromApi");
const mockFetch = fetchAndFormatTasksFromApi as jest.MockedFunction<
  typeof fetchAndFormatTasksFromApi
>;

beforeEach(() => {
  jest.clearAllMocks();
});

const EXISTING_TASKS = {
  old: { id: "old", content: "Previously synced task", order: 0 },
};

function storeWithExistingTasks() {
  const store = createStore();
  store.setTable(TASK_TABLE_ID, EXISTING_TASKS);
  store.setRow(SESSION_TABLE_ID, "s1", { taskId: "old" });
  return store;
}

test("fetches tasks with sort and sets the table on the store", async () => {
  const fakeTable = { "1": { id: "1", content: "Task", order: 0 } };
  mockFetch.mockResolvedValueOnce(fakeTable);

  const mockStore = { setTable: jest.fn() } as never;
  await syncTasksFromApi(mockStore);

  expect(mockFetch).toHaveBeenCalledWith(sortByDueDateAndPriority);
  expect(mockStore.setTable).toHaveBeenCalledWith(TASK_TABLE_ID, fakeTable);
});

test("rejects and leaves previously synced tasks untouched when the fetch fails", async () => {
  mockFetch.mockRejectedValueOnce(new Error("Unauthorized"));
  const store = storeWithExistingTasks();

  await expect(syncTasksFromApi(store)).rejects.toThrow("Unauthorized");

  expect(store.getTable(TASK_TABLE_ID)).toEqual(EXISTING_TASKS);
});

test("an empty result clears the tasks table but leaves sessions untouched", async () => {
  mockFetch.mockResolvedValueOnce({});
  const store = storeWithExistingTasks();

  await syncTasksFromApi(store);

  expect(store.getTable(TASK_TABLE_ID)).toEqual({});
  expect(store.getRow(SESSION_TABLE_ID, "s1")).toEqual({ taskId: "old" });
});
