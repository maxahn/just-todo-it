import { act, renderHook } from "@testing-library/react-native";
import {
  createTestStore,
  testStoreWrapper,
  type TestStore,
} from "@/test-utils/testStore";
import {
  SESSION_TABLE_ID,
  SUBTASK_TABLE_ID,
  SUB_SESSION_TABLE_ID,
  TASK_EXTRA_TABLE_ID,
  TASK_TABLE_ID,
} from "@/store";
import { useBreakdownPrompt } from "../useBreakdownPrompt";

/**
 * Seats the store with an Active Task that has an open Session whose single
 * Sub-Session has run for `elapsedSeconds`, optionally with an estimate (in
 * minutes). This mirrors the elapsed source the timer reads: the sum of the
 * active Session's Sub-Session durations.
 */
function seedActiveTask(
  testStore: TestStore,
  {
    elapsedSeconds,
    estimateMinutes,
  }: { elapsedSeconds: number; estimateMinutes?: number },
) {
  const { store } = testStore;
  const taskId = "t1";
  const sessionId = "s1";
  const start = new Date("2025-01-01T00:00:00.000Z");
  const end = new Date(start.getTime() + elapsedSeconds * 1000);

  store.setRow(TASK_TABLE_ID, taskId, {
    id: taskId,
    content: "t1",
    priority: 1,
  });
  if (estimateMinutes !== undefined) {
    store.setRow(TASK_EXTRA_TABLE_ID, taskId, {
      estimatedDuration: estimateMinutes,
    });
  }
  store.setRow(SESSION_TABLE_ID, sessionId, { id: sessionId, taskId });
  store.setRow(SUB_SESSION_TABLE_ID, "ss1", {
    id: "ss1",
    sessionId,
    start: start.toISOString(),
    end: end.toISOString(),
  });
  store.setValue("activeTaskId", taskId);
  store.setValue("activeSessionId", sessionId);
  return { taskId };
}

describe("useBreakdownPrompt", () => {
  test("fires when elapsed exceeds the estimate and there is no breakdown", async () => {
    const testStore = createTestStore();
    seedActiveTask(testStore, { elapsedSeconds: 120, estimateMinutes: 1 });

    const { result } = await renderHook(() => useBreakdownPrompt(), {
      wrapper: testStoreWrapper(testStore),
    });

    expect(result.current.shouldPrompt).toBe(true);
  });

  test("does not fire when the task has no estimate", async () => {
    const testStore = createTestStore();
    seedActiveTask(testStore, { elapsedSeconds: 120 });

    const { result } = await renderHook(() => useBreakdownPrompt(), {
      wrapper: testStoreWrapper(testStore),
    });

    expect(result.current.shouldPrompt).toBe(false);
  });

  test("does not fire when elapsed is within the estimate", async () => {
    const testStore = createTestStore();
    seedActiveTask(testStore, { elapsedSeconds: 30, estimateMinutes: 1 });

    const { result } = await renderHook(() => useBreakdownPrompt(), {
      wrapper: testStoreWrapper(testStore),
    });

    expect(result.current.shouldPrompt).toBe(false);
  });

  test("does not re-fire after dismiss()", async () => {
    const testStore = createTestStore();
    seedActiveTask(testStore, { elapsedSeconds: 120, estimateMinutes: 1 });

    const { result } = await renderHook(() => useBreakdownPrompt(), {
      wrapper: testStoreWrapper(testStore),
    });

    expect(result.current.shouldPrompt).toBe(true);

    await act(async () => {
      result.current.dismiss();
    });

    expect(result.current.shouldPrompt).toBe(false);
  });

  test("does not fire when the task already has subtasks", async () => {
    const testStore = createTestStore();
    const { taskId } = seedActiveTask(testStore, {
      elapsedSeconds: 120,
      estimateMinutes: 1,
    });
    testStore.store.setRow(SUBTASK_TABLE_ID, "sub1", {
      id: "sub1",
      parentTaskId: taskId,
      title: "Part 1",
      order: 0,
    });

    const { result } = await renderHook(() => useBreakdownPrompt(), {
      wrapper: testStoreWrapper(testStore),
    });

    expect(result.current.shouldPrompt).toBe(false);
  });
});
