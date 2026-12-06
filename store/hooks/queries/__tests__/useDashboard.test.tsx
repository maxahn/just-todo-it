import { act, renderHook } from "@testing-library/react-native";
import type { Store } from "tinybase/store";
import { createTestStore, testStoreWrapper } from "@/test-utils/testStore";
import { SESSION_TABLE_ID, TASK_TABLE_ID } from "@/store";
import {
  useCompletedTodayTasks,
  useFilteredIncompleteTasks,
} from "@/store/hooks/queries/useDashboard";

function addTask(
  store: Store,
  id: string,
  {
    isCompleted = false,
    completedAt,
    dueDate,
    priority = 1,
  }: {
    isCompleted?: boolean;
    completedAt?: string;
    dueDate?: string;
    priority?: number;
  } = {},
) {
  store.setRow(TASK_TABLE_ID, id, {
    id,
    content: id,
    priority,
    isCompleted,
    ...(completedAt ? { completedAt } : {}),
    ...(dueDate ? { dueDate } : {}),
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

  test("excludes a task once its task+session completedAt are cleared (undo)", async () => {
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

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const daysFromNow = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

describe("useFilteredIncompleteTasks", () => {
  function render(
    testStore: ReturnType<typeof createTestStore>,
    filter: "today" | "3days" | "1week" | "all",
  ) {
    return renderHook(() => useFilteredIncompleteTasks(filter), {
      wrapper: testStoreWrapper(testStore),
    });
  }

  test('"all" filter returns every incomplete task, dated and undated', async () => {
    const testStore = createTestStore();
    addTask(testStore.store, "dated", { dueDate: today() });
    addTask(testStore.store, "undated", {});
    addTask(testStore.store, "done", { isCompleted: true, dueDate: today() });

    const { result } = await render(testStore, "all");

    expect(result.current).toContain("dated");
    expect(result.current).toContain("undated");
    expect(result.current).not.toContain("done");
  });

  test('"all" filter sorts dated before undated, by due date then priority', async () => {
    const testStore = createTestStore();
    addTask(testStore.store, "undated-high", { priority: 4 });
    addTask(testStore.store, "later", { dueDate: daysFromNow(5), priority: 1 });
    addTask(testStore.store, "sooner", { dueDate: daysFromNow(1), priority: 1 });

    const { result } = await render(testStore, "all");

    expect(result.current).toEqual(["sooner", "later", "undated-high"]);
  });

  test("overdue tasks appear in 3days and 1week filters", async () => {
    const testStore = createTestStore();
    addTask(testStore.store, "overdue", { dueDate: daysFromNow(-2) });
    addTask(testStore.store, "upcoming", { dueDate: daysFromNow(1) });

    const { result: threeDays } = await render(testStore, "3days");
    expect(threeDays.current).toContain("overdue");
    expect(threeDays.current).toContain("upcoming");

    const { result: oneWeek } = await render(testStore, "1week");
    expect(oneWeek.current).toContain("overdue");
  });

  test("undated tasks do not appear in today, 3days, or 1week filters", async () => {
    const testStore = createTestStore();
    addTask(testStore.store, "undated", {});
    addTask(testStore.store, "dated", { dueDate: today() });

    const { result: todayResult } = await render(testStore, "today");
    expect(todayResult.current).toEqual(["dated"]);

    const { result: threeDays } = await render(testStore, "3days");
    expect(threeDays.current).toEqual(["dated"]);

    const { result: oneWeek } = await render(testStore, "1week");
    expect(oneWeek.current).toEqual(["dated"]);
  });

  test('"all" filter excludes completed tasks', async () => {
    const testStore = createTestStore();
    addTask(testStore.store, "open", { dueDate: today() });
    addTask(testStore.store, "done", { isCompleted: true, dueDate: today() });

    const { result } = await render(testStore, "all");

    expect(result.current).toEqual(["open"]);
  });
});
