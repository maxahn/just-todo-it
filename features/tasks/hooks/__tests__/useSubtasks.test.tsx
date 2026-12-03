import { act, renderHook } from "@testing-library/react-native";
import { createTestStore, testStoreWrapper } from "@/test-utils/testStore";
import { SUBTASK_TABLE_ID } from "@/store";
import { useSubtasks } from "../useSubtasks";

async function renderSubtasks(
  testStore: ReturnType<typeof createTestStore>,
  taskId: string,
) {
  return renderHook(() => useSubtasks(taskId), {
    wrapper: testStoreWrapper(testStore),
  });
}

describe("useSubtasks", () => {
  test("returns this parent's subtasks in order, with derived counts", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    // Two subtasks for t1 (out of order) plus one for another parent.
    store.setRow(SUBTASK_TABLE_ID, "b", {
      parentTaskId: "t1",
      title: "Part 2",
      order: 1,
      isCompleted: false,
    });
    store.setRow(SUBTASK_TABLE_ID, "a", {
      parentTaskId: "t1",
      title: "Part 1",
      order: 0,
      isCompleted: true,
    });
    store.setRow(SUBTASK_TABLE_ID, "x", {
      parentTaskId: "t2",
      title: "Other",
      order: 0,
      isCompleted: false,
    });

    const { result } = await renderSubtasks(testStore, "t1");

    expect(result.current.subtasks.map((s) => s.id)).toEqual(["a", "b"]);
    expect(result.current.hasBreakdown).toBe(true);
    expect(result.current.completedCount).toBe(1);
    expect(result.current.incompleteCount).toBe(1);
  });

  test("reports no breakdown and zero counts when the task has no subtasks", async () => {
    const testStore = createTestStore();
    const { result } = await renderSubtasks(testStore, "t1");

    expect(result.current.subtasks).toEqual([]);
    expect(result.current.hasBreakdown).toBe(false);
    expect(result.current.completedCount).toBe(0);
    expect(result.current.incompleteCount).toBe(0);
  });

  test("reacts to a subtask being completed", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    store.setRow(SUBTASK_TABLE_ID, "a", {
      parentTaskId: "t1",
      title: "Part 1",
      order: 0,
      isCompleted: false,
    });
    const { result } = await renderSubtasks(testStore, "t1");
    expect(result.current.incompleteCount).toBe(1);

    await act(async () => {
      store.setCell(SUBTASK_TABLE_ID, "a", "isCompleted", true);
    });

    expect(result.current.incompleteCount).toBe(0);
    expect(result.current.completedCount).toBe(1);
  });
});
