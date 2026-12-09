import { act, renderHook } from "@testing-library/react-native";
import { createTestStore, testStoreWrapper } from "@/test-utils/testStore";
import {
  DISTRACTION_TABLE_ID,
  SESSION_TABLE_ID,
  SUB_SESSION_TABLE_ID,
  TASK_EXTRA_TABLE_ID,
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
const mockCloseTask = remoteSource.closeTask as jest.MockedFunction<
  typeof remoteSource.closeTask
>;

beforeEach(() => {
  jest.clearAllMocks();
  mockReopenTask.mockResolvedValue(undefined);
  mockCloseTask.mockResolvedValue(undefined);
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

  // Recurring-task occurrence scope: starting a session snapshots the task's
  // current dueDate onto the session as `occurrenceDate`, so Todoist-advanced
  // occurrences of the same task.id can be distinguished downstream.
  test("snapshots the task's dueDate into occurrenceDate on the new session", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    store.setRow(TASK_TABLE_ID, "t1", {
      id: "t1",
      content: "Daily standup",
      dueDate: "2026-12-08",
      dueIsRecurring: true,
    });

    const { result } = await renderHook(() => useSession(), {
      wrapper: testStoreWrapper(testStore),
    });

    await act(async () => {
      result.current.start("t1");
    });

    const sessionId = store.getValue("activeSessionId") as string;
    expect(store.getCell(SESSION_TABLE_ID, sessionId, "occurrenceDate")).toBe(
      "2026-12-08",
    );
  });

  test("omits occurrenceDate when the task has no dueDate", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    store.setRow(TASK_TABLE_ID, "t1", { id: "t1", content: "Ad-hoc" });

    const { result } = await renderHook(() => useSession(), {
      wrapper: testStoreWrapper(testStore),
    });

    await act(async () => {
      result.current.start("t1");
    });

    const sessionId = store.getValue("activeSessionId") as string;
    expect(
      store.getCell(SESSION_TABLE_ID, sessionId, "occurrenceDate"),
    ).toBeUndefined();
  });
});

describe("useSession.togglePause", () => {
  test("pausing ends the running sub-session and marks the timer paused", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    store.setRow(SESSION_TABLE_ID, "s1", { id: "s1", taskId: "t1" });
    // A running segment: start set, no end yet.
    store.setRow(SUB_SESSION_TABLE_ID, "ss-run", {
      id: "ss-run",
      sessionId: "s1",
      start: "2025-01-01T00:00:00.000Z",
    });
    store.setValue("activeSessionId", "s1");
    store.setValue("activeSubSessionId", "ss-run");
    store.setValue("isTimerPaused", false);

    const { result } = await renderHook(() => useSession(), {
      wrapper: testStoreWrapper(testStore),
    });

    await act(async () => {
      result.current.togglePause();
    });

    // The current sub-session is closed off and the timer reads paused.
    expect(store.getCell(SUB_SESSION_TABLE_ID, "ss-run", "end")).toBeTruthy();
    expect(store.getValue("isTimerPaused")).toBe(true);
    // No sub-session is active while paused.
    expect(store.getValue("activeSubSessionId")).toBe("");
  });

  test("resuming opens a fresh running sub-session and clears the pause", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    store.setRow(SESSION_TABLE_ID, "s1", { id: "s1", taskId: "t1" });
    // Paused state: a closed segment and no active sub-session.
    store.setRow(SUB_SESSION_TABLE_ID, "ss-done", {
      id: "ss-done",
      sessionId: "s1",
      start: "2025-01-01T00:00:00.000Z",
      end: "2025-01-01T00:25:00.000Z",
    });
    store.setValue("activeSessionId", "s1");
    store.setValue("activeSubSessionId", "");
    store.setValue("isTimerPaused", true);

    const { result } = await renderHook(() => useSession(), {
      wrapper: testStoreWrapper(testStore),
    });

    await act(async () => {
      result.current.togglePause();
    });

    // A new, still-running segment is now active (started, not yet ended).
    const newSubId = store.getValue("activeSubSessionId") as string;
    expect(newSubId).toBeTruthy();
    expect(newSubId).not.toBe("ss-done");
    expect(store.getCell(SUB_SESSION_TABLE_ID, newSubId, "start")).toBeTruthy();
    expect(store.getCell(SUB_SESSION_TABLE_ID, newSubId, "end")).toBeUndefined();
    expect(store.getValue("isTimerPaused")).toBe(false);
  });

  test("throws when there is no active session", async () => {
    const testStore = createTestStore();

    const { result } = await renderHook(() => useSession(), {
      wrapper: testStoreWrapper(testStore),
    });

    expect(() => result.current.togglePause()).toThrow("No active session");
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

describe("useSession.complete", () => {
  test("completes a running session: marks the task done, closes it remotely, and finishes the session", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    store.setRow(TASK_TABLE_ID, "t1", { id: "t1", content: "t1", priority: 1 });
    // The task carries an estimate, which the completed session snapshots.
    store.setRow(TASK_EXTRA_TABLE_ID, "t1", { estimatedDuration: 30 });
    store.setRow(SESSION_TABLE_ID, "s1", { id: "s1", taskId: "t1" });
    store.setRow(SUB_SESSION_TABLE_ID, "ss-run", {
      id: "ss-run",
      sessionId: "s1",
      start: "2025-01-01T00:00:00.000Z",
    });
    store.setValue("activeTaskId", "t1");
    store.setValue("activeSessionId", "s1");
    store.setValue("activeSubSessionId", "ss-run");

    const { result } = await renderHook(() => useSession(), {
      wrapper: testStoreWrapper(testStore),
    });

    await act(async () => {
      await result.current.complete("t1");
    });

    // Marked done locally.
    expect(store.getCell(TASK_TABLE_ID, "t1", "isCompleted")).toBe(true);
    expect(store.getCell(TASK_TABLE_ID, "t1", "completedAt")).toBeTruthy();
    // Closed in the Remote Source.
    expect(mockCloseTask).toHaveBeenCalledWith("t1");
    // Session finished: completion stamped, estimate snapshotted, segment ended.
    expect(store.getCell(SESSION_TABLE_ID, "s1", "completedAt")).toBeTruthy();
    expect(store.getCell(SESSION_TABLE_ID, "s1", "estimatedDuration")).toBe(30);
    expect(store.getCell(SUB_SESSION_TABLE_ID, "ss-run", "end")).toBeTruthy();
    // All active pointers cleared.
    expect(store.getValue("activeTaskId")).toBe("");
    expect(store.getValue("activeSessionId")).toBe("");
    expect(store.getValue("activeSubSessionId")).toBe("");
  });

  test("completes a paused task cleanly, with no running sub-session to finish", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    store.setRow(TASK_TABLE_ID, "t1", { id: "t1", content: "t1", priority: 1 });
    store.setRow(SESSION_TABLE_ID, "s1", { id: "s1", taskId: "t1" });
    // Paused: a closed segment and no active sub-session.
    store.setRow(SUB_SESSION_TABLE_ID, "ss-done", {
      id: "ss-done",
      sessionId: "s1",
      start: "2025-01-01T00:00:00.000Z",
      end: "2025-01-01T00:25:00.000Z",
    });
    store.setValue("activeTaskId", "t1");
    store.setValue("activeSessionId", "s1");
    store.setValue("activeSubSessionId", "");
    store.setValue("isTimerPaused", true);

    const { result } = await renderHook(() => useSession(), {
      wrapper: testStoreWrapper(testStore),
    });

    await act(async () => {
      await result.current.complete("t1");
    });

    // Finishes without crashing; task done, session closed, pause cleared.
    expect(store.getCell(TASK_TABLE_ID, "t1", "isCompleted")).toBe(true);
    expect(store.getCell(SESSION_TABLE_ID, "s1", "completedAt")).toBeTruthy();
    expect(store.getValue("activeSessionId")).toBe("");
    expect(store.getValue("activeTaskId")).toBe("");
    expect(store.getValue("isTimerPaused")).toBe(false);
    // The recorded segment is untouched.
    expect(store.hasRow(SUB_SESSION_TABLE_ID, "ss-done")).toBe(true);
  });

  test("completes a task with no active session (direct completion)", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    store.setRow(TASK_TABLE_ID, "t1", { id: "t1", content: "t1", priority: 1 });
    store.setValue("activeTaskId", "t1");

    const { result } = await renderHook(() => useSession(), {
      wrapper: testStoreWrapper(testStore),
    });

    await act(async () => {
      await result.current.complete("t1");
    });

    expect(store.getCell(TASK_TABLE_ID, "t1", "isCompleted")).toBe(true);
    expect(store.getCell(TASK_TABLE_ID, "t1", "completedAt")).toBeTruthy();
    expect(mockCloseTask).toHaveBeenCalledWith("t1");
    expect(store.getValue("activeTaskId")).toBe("");
  });

  test("throws when called with no task id", async () => {
    const testStore = createTestStore();

    const { result } = await renderHook(() => useSession(), {
      wrapper: testStoreWrapper(testStore),
    });

    await expect(
      act(async () => {
        await result.current.complete("");
      }),
    ).rejects.toThrow("No active task");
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

describe("useSession.recordDistraction", () => {
  test("creates a distraction row and increments the active sub-session count", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    store.setRow(SESSION_TABLE_ID, "s1", { id: "s1", taskId: "t1" });
    store.setRow(SUB_SESSION_TABLE_ID, "ss1", {
      id: "ss1",
      sessionId: "s1",
      start: "2025-01-01T00:00:00.000Z",
      distractionCount: 0,
    });
    store.setValue("activeSessionId", "s1");
    store.setValue("activeSubSessionId", "ss1");

    const { result } = await renderHook(() => useSession(), {
      wrapper: testStoreWrapper(testStore),
    });

    await act(async () => {
      result.current.recordDistraction();
    });

    // A distraction row was created with the correct sessionId and a timestamp.
    const distractionTable = store.getTable(DISTRACTION_TABLE_ID);
    const rows = Object.values(distractionTable);
    expect(rows).toHaveLength(1);
    expect(rows[0].sessionId).toBe("s1");
    expect(rows[0].timestamp).toBeTruthy();

    // The active sub-session's count was incremented.
    expect(store.getCell(SUB_SESSION_TABLE_ID, "ss1", "distractionCount")).toBe(
      1,
    );
  });

  test("recording while paused creates a distraction row but does not throw", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    store.setRow(SESSION_TABLE_ID, "s1", { id: "s1", taskId: "t1" });
    store.setRow(SUB_SESSION_TABLE_ID, "ss-done", {
      id: "ss-done",
      sessionId: "s1",
      start: "2025-01-01T00:00:00.000Z",
      end: "2025-01-01T00:05:00.000Z",
      distractionCount: 0,
    });
    store.setValue("activeSessionId", "s1");
    store.setValue("activeSubSessionId", "");
    store.setValue("isTimerPaused", true);

    const { result } = await renderHook(() => useSession(), {
      wrapper: testStoreWrapper(testStore),
    });

    await act(async () => {
      result.current.recordDistraction();
    });

    // A distraction row is still created (the timestamp matters for the timeline).
    const distractionTable = store.getTable(DISTRACTION_TABLE_ID);
    const rows = Object.values(distractionTable);
    expect(rows).toHaveLength(1);
    expect(rows[0].sessionId).toBe("s1");

    // The completed sub-session's count is not touched.
    expect(
      store.getCell(SUB_SESSION_TABLE_ID, "ss-done", "distractionCount"),
    ).toBe(0);
  });

  test("multiple distractions increment the count correctly", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    store.setRow(SESSION_TABLE_ID, "s1", { id: "s1", taskId: "t1" });
    store.setRow(SUB_SESSION_TABLE_ID, "ss1", {
      id: "ss1",
      sessionId: "s1",
      start: "2025-01-01T00:00:00.000Z",
      distractionCount: 0,
    });
    store.setValue("activeSessionId", "s1");
    store.setValue("activeSubSessionId", "ss1");

    const { result } = await renderHook(() => useSession(), {
      wrapper: testStoreWrapper(testStore),
    });

    await act(async () => {
      result.current.recordDistraction();
    });
    await act(async () => {
      result.current.recordDistraction();
    });
    await act(async () => {
      result.current.recordDistraction();
    });

    const distractionTable = store.getTable(DISTRACTION_TABLE_ID);
    expect(Object.values(distractionTable)).toHaveLength(3);
    expect(store.getCell(SUB_SESSION_TABLE_ID, "ss1", "distractionCount")).toBe(
      3,
    );
  });
});
