import { syncTasksFromApi } from "../syncTasksFromApi";
import { fetchAndFormatTasksFromApi } from "../fetchAndFormatTasksFromApi";
import { TASK_TABLE_ID } from "../../index";
import { sortByDueDateAndPriority } from "@/features/tasks/utils/sortTasks";

jest.mock("../fetchAndFormatTasksFromApi");
const mockFetch = fetchAndFormatTasksFromApi as jest.MockedFunction<
  typeof fetchAndFormatTasksFromApi
>;

test("fetches tasks with sort and sets the table on the store", async () => {
  const fakeTable = { "1": { id: "1", content: "Task", order: 0 } };
  mockFetch.mockResolvedValueOnce(fakeTable);

  const mockStore = { setTable: jest.fn() } as never;
  await syncTasksFromApi(mockStore);

  expect(mockFetch).toHaveBeenCalledWith(sortByDueDateAndPriority);
  expect(mockStore.setTable).toHaveBeenCalledWith(TASK_TABLE_ID, fakeTable);
});
