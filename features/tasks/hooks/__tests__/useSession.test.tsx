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
