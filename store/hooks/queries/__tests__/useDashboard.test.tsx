import { act, renderHook } from "@testing-library/react-native";
import type { Store } from "tinybase/store";
import { createTestStore, testStoreWrapper } from "@/test-utils/testStore";
import { SESSION_TABLE_ID, TASK_TABLE_ID } from "@/store";
import { useCompletedTodayTasks } from "@/store/hooks/queries/useDashboard";

function addTask(
  store: Store,
  id: string,
  { isCompleted = false, completedAt }: { isCompleted?: boolean; completedAt?: string } = {},
) {
  store.setRow(TASK_TABLE_ID, id, {
    id,
    content: id,
    priority: 1,
    isCompleted,
    ...(completedAt ? { completedAt } : {}),
  });
}

function addSession(store: Store, id: string, taskId: string, completedAt: string) {
  store.setRow(SESSION_TABLE_ID, id, { id, taskId, completedAt });
}

const now = () => new Date().toISOString();
const yesterday = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString();
};

describe("useCompletedTodayTasks", () => {
  function render(testStore: ReturnType<typeof createTestStore>) {
    return renderHook(() => useCompletedTodayTasks(), {
      wrapper: testStoreWrapper(testStore),
    });
  }

  test("includes a task completed today directly (no session)", async () => {
    const testStore = createTestStore();
    addTask(testStore.store, "direct", { isCompleted: true, completedAt: now() });

    const { result } = await render(testStore);

    expect(result.current).toEqual(["direct"]);
  });

  test("excludes a task completed on a previous day", async () => {
    const testStore = createTestStore();
    addTask(testStore.store, "old", { isCompleted: true, completedAt: yesterday() });

    const { result } = await render(testStore);

    expect(result.current).toEqual([]);
  });

  test("still includes a session-based completion with no task completedAt", async () => {
    const testStore = createTestStore();
    addTask(testStore.store, "viaSession", { isCompleted: true });
    addSession(testStore.store, "s1", "viaSession", now());

    const { result } = await render(testStore);

    expect(result.current).toEqual(["viaSession"]);
  });

  test("dedupes a task completed today via both session and task timestamp", async () => {
    const testStore = createTestStore();
    addTask(testStore.store, "both", { isCompleted: true, completedAt: now() });
    addSession(testStore.store, "s1", "both", now());

    const { result } = await render(testStore);

    expect(result.current).toEqual(["both"]);
  });

  test("excludes a task once its task and session completedAt are cleared (undo)", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    addTask(store, "undone", { isCompleted: true, completedAt: now() });
    addSession(store, "s1", "undone", now());

    const { result } = await render(testStore);
    expect(result.current).toEqual(["undone"]);

    await act(async () => {
      store.setCell(TASK_TABLE_ID, "undone", "isCompleted", false);
      store.delCell(TASK_TABLE_ID, "undone", "completedAt");
      store.delCell(SESSION_TABLE_ID, "s1", "completedAt");
    });

    expect(result.current).toEqual([]);
  });
});
