import { act, renderHook } from "@testing-library/react-native";
import { createTestStore, testStoreWrapper } from "@/test-utils/testStore";
import { SESSION_TABLE_ID, TASK_EXTRA_TABLE_ID } from "@/store";
import { useActiveTask } from "../useActiveTask";

describe("useActiveTask.setActiveTask", () => {
  test("selects a task as the Active Task without opening a Session", async () => {
    const testStore = createTestStore();
    const { store } = testStore;

    const { result } = await renderHook(() => useActiveTask(), {
      wrapper: testStoreWrapper(testStore),
    });

    await act(async () => {
      result.current.setActiveTask("t1");
    });

    // The task is now active...
    expect(store.getValue("activeTaskId")).toBe("t1");
    // ...but selection alone must NOT start a Session (user story 2).
    expect(store.getValue("activeSessionId")).toBe("");
    expect(store.getValue("activeSubSessionId")).toBe("");
    expect(store.getRowIds(SESSION_TABLE_ID)).toEqual([]);
  });
});

describe("useActiveTask.activeTaskId", () => {
  test("reflects the current active task value from the store", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    store.setValue("activeTaskId", "t7");

    const { result } = await renderHook(() => useActiveTask(), {
      wrapper: testStoreWrapper(testStore),
    });

    expect(result.current.activeTaskId).toBe("t7");
  });
});

describe("useActiveTask.updateTaskExtra", () => {
  test("writes local-only metadata for a task without touching the network", async () => {
    const testStore = createTestStore();
    const { store } = testStore;

    const { result } = await renderHook(() => useActiveTask(), {
      wrapper: testStoreWrapper(testStore),
    });

    await act(async () => {
      result.current.updateTaskExtra("t1", { anxietyLevel: 3, difficulty: 2 });
    });

    expect(store.getCell(TASK_EXTRA_TABLE_ID, "t1", "anxietyLevel")).toBe(3);
    expect(store.getCell(TASK_EXTRA_TABLE_ID, "t1", "difficulty")).toBe(2);
  });

  test("merges into existing extra rather than replacing it", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    store.setRow(TASK_EXTRA_TABLE_ID, "t1", {
      estimatedDuration: 25,
      anxietyLevel: 1,
    });

    const { result } = await renderHook(() => useActiveTask(), {
      wrapper: testStoreWrapper(testStore),
    });

    await act(async () => {
      result.current.updateTaskExtra("t1", { anxietyLevel: 4 });
    });

    // Updated field changes; untouched field survives.
    expect(store.getCell(TASK_EXTRA_TABLE_ID, "t1", "anxietyLevel")).toBe(4);
    expect(store.getCell(TASK_EXTRA_TABLE_ID, "t1", "estimatedDuration")).toBe(
      25,
    );
  });
});

describe("useActiveTask.setEstimatedDuration", () => {
  test("sets the Estimated Duration in minutes", async () => {
    const testStore = createTestStore();
    const { store } = testStore;

    const { result } = await renderHook(() => useActiveTask(), {
      wrapper: testStoreWrapper(testStore),
    });

    await act(async () => {
      result.current.setEstimatedDuration("t1", 45);
    });

    expect(store.getCell(TASK_EXTRA_TABLE_ID, "t1", "estimatedDuration")).toBe(
      45,
    );
  });

  test("clearing with null removes the estimate", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    store.setRow(TASK_EXTRA_TABLE_ID, "t1", {
      estimatedDuration: 45,
      difficulty: 2,
    });

    const { result } = await renderHook(() => useActiveTask(), {
      wrapper: testStoreWrapper(testStore),
    });

    await act(async () => {
      result.current.setEstimatedDuration("t1", null);
    });

    // The estimate is gone; other metadata is left intact.
    expect(
      store.getCell(TASK_EXTRA_TABLE_ID, "t1", "estimatedDuration"),
    ).toBeUndefined();
    expect(store.getCell(TASK_EXTRA_TABLE_ID, "t1", "difficulty")).toBe(2);
  });
});
