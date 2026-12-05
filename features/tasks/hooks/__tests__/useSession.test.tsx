import { act, renderHook } from "@testing-library/react-native";
import { createTestStore, testStoreWrapper } from "@/test-utils/testStore";
import {
  SESSION_TABLE_ID,
  SUB_SESSION_TABLE_ID,
  TASK_TABLE_ID,
} from "@/store";
import { remoteSource } from "@/features/tasks/remote";
import { useSession } from "../useSession";

jest.mock("@/features/tasks/remote", () => ({
  remoteSource: { pullChanges: jest.fn(), closeTask: jest.fn(), reopenTask: jest.fn() },
}));

const mockReopenTask = remoteSource.reopenTask as jest.MockedFunction<
  typeof remoteSource.reopenTask
>;

beforeEach(() => {
  jest.clearAllMocks();
  mockReopenTask.mockResolvedValue(undefined);
});

describe("useSession.start", () => {
  test("creates a session row with the given subtaskId", async () => {
    const testStore = createTestStore();
    const { store } = testStore;

    const { result } = await renderHook(() => useSession(), {
      wrapper: testStoreWrapper(testStore),
    });

    await act(async () => {
      result.current.start("t1", "sub1");
    });

    const sessionId = store.getValue("activeSessionId") as string;
    expect(sessionId).toBeTruthy();
    expect(store.getCell(SESSION_TABLE_ID, sessionId, "taskId")).toBe("t1");
    expect(store.getCell(SESSION_TABLE_ID, sessionId, "subtaskId")).toBe("sub1");
  });

  test("creates a session row with no subtaskId cell when omitted", async () => {
    const testStore = createTestStore();
    const { store } = testStore;

    const { result } = await renderHook(() => useSession(), {
      wrapper: testStoreWrapper(testStore),
    });

    await act(async () => {
      result.current.start("t1");
    });

    const sessionId = store.getValue("activeSessionId") as string;
    expect(sessionId).toBeTruthy();
    expect(store.getCell(SESSION_TABLE_ID, sessionId, "taskId")).toBe("t1");
    expect(
      store.getCell(SESSION_TABLE_ID, sessionId, "subtaskId"),
    ).toBeUndefined();
  });
});

describe("useSession.cancel", () => {
  test("discards the active sub-session but preserves completed ones and keeps the session", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    store.setRow(SESSION_TABLE_ID, "s1", { id: "s1", taskId: "t1" });
    // A completed segment (real work the user did): both start and end set.
    store.setRow(SUB_SESSION_TABLE_ID, "ss-done", {
      id: "ss-done",
      sessionId: "s1",
      start: "2025-01-01T00:00:00.000Z",
      end: "2025-01-01T00:25:00.000Z",
    });
    // The active segment the user is abandoning: no end.
    store.setRow(SUB_SESSION_TABLE_ID, "ss-active", {
      id: "ss-active",
      sessionId: "s1",
      start: "2025-01-01T00:25:00.000Z",
    });
    store.setValue("activeSessionId", "s1");
    store.setValue("activeSubSessionId", "ss-active");

    const { result } = await renderHook(() => useSession(), {
      wrapper: testStoreWrapper(testStore),
    });

    await act(async () => {
      result.current.cancel();
    });

    // Completed work survives; the abandoned segment is gone.
    expect(store.hasRow(SUB_SESSION_TABLE_ID, "ss-done")).toBe(true);
    expect(store.hasRow(SUB_SESSION_TABLE_ID, "ss-active")).toBe(false);
    // Session is kept (it holds real work) and stamped as cancelled.
    expect(store.hasRow(SESSION_TABLE_ID, "s1")).toBe(true);
    expect(store.getCell(SESSION_TABLE_ID, "s1", "cancelledAt")).toBeTruthy();
    // Active pointers are cleared.
    expect(store.getValue("activeSessionId")).toBe("");
    expect(store.getValue("activeSubSessionId")).toBe("");
  });

  test("deletes the whole session when no completed sub-sessions remain", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    store.setRow(SESSION_TABLE_ID, "s1", { id: "s1", taskId: "t1" });
    // Only an active, unfinished segment — no completed work to keep.
    store.setRow(SUB_SESSION_TABLE_ID, "ss-active", {
      id: "ss-active",
      sessionId: "s1",
      start: "2025-01-01T00:00:00.000Z",
    });
    store.setValue("activeSessionId", "s1");
    store.setValue("activeSubSessionId", "ss-active");

    const { result } = await renderHook(() => useSession(), {
      wrapper: testStoreWrapper(testStore),
    });

    await act(async () => {
      result.current.cancel();
    });

    // Nothing worth keeping: the session and its only segment are both gone.
    expect(store.hasRow(SUB_SESSION_TABLE_ID, "ss-active")).toBe(false);
    expect(store.hasRow(SESSION_TABLE_ID, "s1")).toBe(false);
    expect(store.getValue("activeSessionId")).toBe("");
    expect(store.getValue("activeSubSessionId")).toBe("");
  });
});

describe("useSession.reopen", () => {
  test("reverses a session-based completion, keeping sub-sessions", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    store.setRow(TASK_TABLE_ID, "t1", {
      id: "t1",
      content: "t1",
      priority: 1,
      isCompleted: true,
      completedAt: new Date().toISOString(),
    });
    store.setRow(SESSION_TABLE_ID, "s1", {
      id: "s1",
      taskId: "t1",
      completedAt: new Date().toISOString(),
    });
    store.setRow(SUB_SESSION_TABLE_ID, "ss1", {
      id: "ss1",
      sessionId: "s1",
      start: "2025-01-01T00:00:00.000Z",
      end: "2025-01-01T00:25:00.000Z",
    });

    const { result } = await renderHook(() => useSession(), {
      wrapper: testStoreWrapper(testStore),
    });

    await act(async () => {
      await result.current.reopen("t1");
    });

    expect(mockReopenTask).toHaveBeenCalledWith("t1");
    expect(store.getCell(TASK_TABLE_ID, "t1", "isCompleted")).toBe(false);
    expect(store.getCell(TASK_TABLE_ID, "t1", "completedAt")).toBeUndefined();
    expect(store.getCell(SESSION_TABLE_ID, "s1", "completedAt")).toBeUndefined();
    // Session + sub-session (recorded time) preserved.
    expect(store.hasRow(SESSION_TABLE_ID, "s1")).toBe(true);
    expect(store.hasRow(SUB_SESSION_TABLE_ID, "ss1")).toBe(true);
  });

  test("reverses a direct completion with no session", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    store.setRow(TASK_TABLE_ID, "t1", {
      id: "t1",
      content: "t1",
      priority: 1,
      isCompleted: true,
      completedAt: new Date().toISOString(),
    });

    const { result } = await renderHook(() => useSession(), {
      wrapper: testStoreWrapper(testStore),
    });

    await act(async () => {
      await result.current.reopen("t1");
    });

    expect(mockReopenTask).toHaveBeenCalledWith("t1");
    expect(store.getCell(TASK_TABLE_ID, "t1", "isCompleted")).toBe(false);
    expect(store.getCell(TASK_TABLE_ID, "t1", "completedAt")).toBeUndefined();
  });
});
