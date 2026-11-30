import { act, renderHook } from "@testing-library/react-native";
import type { Store } from "tinybase/store";
import { createTestStore, testStoreWrapper } from "@/test-utils/testStore";
import { TASK_TABLE_ID } from "@/store";
import { useSortedIncompleteTasks } from "@/store/hooks/queries/useTasks";

function addTask(
  store: Store,
  id: string,
  priority: number,
  dueDate?: string,
  isCompleted = false,
) {
  store.setRow(TASK_TABLE_ID, id, {
    id,
    isCompleted,
    content: id,
    priority,
    ...(dueDate ? { dueDate } : {}),
  });
}

describe("useSortedIncompleteTasks", () => {
  test("returns incomplete task ids sorted by due date then priority", async () => {
    const testStore = createTestStore();
    addTask(testStore.store, "undated", 2);
    addTask(testStore.store, "late", 4, "2025-06-01");
    addTask(testStore.store, "early", 1, "2025-01-01");

    const { result } = await renderHook(() => useSortedIncompleteTasks(), {
      wrapper: testStoreWrapper(testStore),
    });

    expect(result.current).toEqual(["early", "late", "undated"]);
  });

  test("excludes completed tasks", async () => {
    const testStore = createTestStore();
    addTask(testStore.store, "open", 1, "2025-01-01");
    addTask(testStore.store, "done", 4, "2025-01-01", true);

    const { result } = await renderHook(() => useSortedIncompleteTasks(), {
      wrapper: testStoreWrapper(testStore),
    });

    expect(result.current).toEqual(["open"]);
  });

  test("re-sorts reactively when a task row is added", async () => {
    const testStore = createTestStore();
    addTask(testStore.store, "late", 4, "2025-06-01");
    addTask(testStore.store, "early", 1, "2025-01-01");

    const { result } = await renderHook(() => useSortedIncompleteTasks(), {
      wrapper: testStoreWrapper(testStore),
    });

    expect(result.current).toEqual(["early", "late"]);

    await act(async () => {
      addTask(testStore.store, "earliest", 1, "2024-01-01");
    });

    expect(result.current).toEqual(["earliest", "early", "late"]);
  });
});
