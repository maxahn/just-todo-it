import { act, renderHook } from "@testing-library/react-native";
import { createTestStore, testStoreWrapper } from "@/test-utils/testStore";
import { SESSION_TABLE_ID, SUBTASK_TABLE_ID } from "@/store";
import { useBreakdown } from "../useBreakdown";
import { useSession } from "../useSession";

jest.mock("@/features/tasks/remote", () => ({
  remoteSource: {
    pullChanges: jest.fn(),
    closeTask: jest.fn(),
    reopenTask: jest.fn(),
  },
}));

/** Render `useBreakdown` alongside `useSession` so tests can drive sessions. */
function renderBreakdown(testStore: ReturnType<typeof createTestStore>) {
  return renderHook(
    () => ({ breakdown: useBreakdown(), session: useSession() }),
    { wrapper: testStoreWrapper(testStore) },
  );
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("useBreakdown.createBreakdown", () => {
  test("with an active session: creates rows, re-attributes session to first subtask, does not interrupt it", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    const { result } = await renderBreakdown(testStore);

    await act(async () => {
      result.current.session.start("t1");
    });
    const sessionId = store.getValue("activeSessionId") as string;

    let ids: string[] = [];
    await act(async () => {
      ids = result.current.breakdown.createBreakdown("t1", [
        { title: "Part 1" },
        { title: "Part 2" },
      ]);
    });

    // Rows created.
    expect(result.current.breakdown.getSubtasks("t1")).toHaveLength(2);
    // Re-attributed to the first subtask.
    expect(store.getCell(SESSION_TABLE_ID, sessionId, "subtaskId")).toBe(
      ids[0],
    );
    // Session not interrupted: same session, no completion/cancellation.
    expect(store.getValue("activeSessionId")).toBe(sessionId);
    expect(store.getRowIds(SESSION_TABLE_ID)).toHaveLength(1);
    expect(
      store.getCell(SESSION_TABLE_ID, sessionId, "completedAt"),
    ).toBeUndefined();
    expect(
      store.getCell(SESSION_TABLE_ID, sessionId, "cancelledAt"),
    ).toBeUndefined();
  });

  test("without an active session: creates rows, no session modification", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    const { result } = await renderBreakdown(testStore);

    await act(async () => {
      result.current.breakdown.createBreakdown("t1", [
        { title: "Part 1" },
        { title: "Part 2" },
      ]);
    });

    expect(result.current.breakdown.getSubtasks("t1")).toHaveLength(2);
    expect(store.getValue("activeSessionId")).toBe("");
    expect(store.getRowIds(SESSION_TABLE_ID)).toHaveLength(0);
  });

  test("rejects fewer than 2 subtasks", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    const { result } = await renderBreakdown(testStore);

    await act(async () => {
      expect(() =>
        result.current.breakdown.createBreakdown("t1", [{ title: "Part 1" }]),
      ).toThrow();
    });
    expect(store.getRowIds(SUBTASK_TABLE_ID)).toHaveLength(0);
  });

  test("assigns sequential 0-based order and persists estimatedDuration", async () => {
    const testStore = createTestStore();
    const { result } = await renderBreakdown(testStore);

    await act(async () => {
      result.current.breakdown.createBreakdown("t1", [
        { title: "Part 1", estimatedDuration: 15 },
        { title: "Part 2" },
        { title: "Part 3", estimatedDuration: 30 },
      ]);
    });

    const subtasks = result.current.breakdown.getSubtasks("t1");
    expect(subtasks.map((s) => s.order)).toEqual([0, 1, 2]);
    expect(subtasks[0].estimatedDuration).toBe(15);
    expect(subtasks[1].estimatedDuration).toBeUndefined();
    expect(subtasks[2].estimatedDuration).toBe(30);
  });
});

describe("useBreakdown.getSubtasks", () => {
  test("returns subtasks in order with completion state", async () => {
    const testStore = createTestStore();
    const { result } = await renderBreakdown(testStore);

    await act(async () => {
      result.current.breakdown.createBreakdown("t1", [
        { title: "Part 1" },
        { title: "Part 2" },
      ]);
    });

    const subtasks = result.current.breakdown.getSubtasks("t1");
    expect(subtasks.map((s) => s.title)).toEqual(["Part 1", "Part 2"]);
    expect(subtasks.every((s) => s.isCompleted === false)).toBe(true);
  });
});

describe("useBreakdown.addSubtask", () => {
  test("appends with order = current max + 1", async () => {
    const testStore = createTestStore();
    const { result } = await renderBreakdown(testStore);

    await act(async () => {
      result.current.breakdown.createBreakdown("t1", [
        { title: "Part 1" },
        { title: "Part 2" },
      ]);
    });
    await act(async () => {
      result.current.breakdown.addSubtask("t1", "Part 3");
    });

    const subtasks = result.current.breakdown.getSubtasks("t1");
    expect(subtasks.map((s) => s.title)).toEqual(["Part 1", "Part 2", "Part 3"]);
    expect(subtasks.map((s) => s.order)).toEqual([0, 1, 2]);
  });
});

describe("useBreakdown.removeSubtask", () => {
  test("deletes the row", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    const { result } = await renderBreakdown(testStore);

    let ids: string[] = [];
    await act(async () => {
      ids = result.current.breakdown.createBreakdown("t1", [
        { title: "Part 1" },
        { title: "Part 2" },
      ]);
    });
    await act(async () => {
      result.current.breakdown.removeSubtask(ids[1]);
    });

    expect(store.hasRow(SUBTASK_TABLE_ID, ids[1])).toBe(false);
    expect(result.current.breakdown.getSubtasks("t1")).toHaveLength(1);
  });

  test("rejects removing a completed subtask", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    const { result } = await renderBreakdown(testStore);

    let ids: string[] = [];
    await act(async () => {
      ids = result.current.breakdown.createBreakdown("t1", [
        { title: "Part 1" },
        { title: "Part 2" },
      ]);
      store.setCell(SUBTASK_TABLE_ID, ids[0], "isCompleted", true);
    });

    await act(async () => {
      expect(() => result.current.breakdown.removeSubtask(ids[0])).toThrow();
    });
    expect(store.hasRow(SUBTASK_TABLE_ID, ids[0])).toBe(true);
  });

  test("rejects removing a subtask that has the active session", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    const { result } = await renderBreakdown(testStore);

    await act(async () => {
      result.current.session.start("t1");
    });
    let ids: string[] = [];
    await act(async () => {
      // Re-attributes the active session to the first subtask.
      ids = result.current.breakdown.createBreakdown("t1", [
        { title: "Part 1" },
        { title: "Part 2" },
      ]);
    });

    await act(async () => {
      expect(() => result.current.breakdown.removeSubtask(ids[0])).toThrow();
    });
    expect(store.hasRow(SUBTASK_TABLE_ID, ids[0])).toBe(true);
    // A non-active subtask can still be removed.
    await act(async () => {
      result.current.breakdown.removeSubtask(ids[1]);
    });
    expect(store.hasRow(SUBTASK_TABLE_ID, ids[1])).toBe(false);
  });
});

describe("useBreakdown.switchToSubtask", () => {
  test("ends the current session and starts a new one on the target subtask without completing either", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    const { result } = await renderBreakdown(testStore);

    await act(async () => {
      result.current.session.start("t1");
    });
    let ids: string[] = [];
    await act(async () => {
      // Active session is re-attributed to the first subtask.
      ids = result.current.breakdown.createBreakdown("t1", [
        { title: "Part 1" },
        { title: "Part 2" },
      ]);
    });
    const firstSessionId = store.getValue("activeSessionId") as string;

    await act(async () => {
      result.current.breakdown.switchToSubtask(ids[1]);
    });

    // Prior session ended (completed, not cancelled).
    expect(
      store.getCell(SESSION_TABLE_ID, firstSessionId, "completedAt"),
    ).toBeTruthy();
    expect(
      store.getCell(SESSION_TABLE_ID, firstSessionId, "cancelledAt"),
    ).toBeUndefined();
    // New session started on the target subtask.
    const newSessionId = store.getValue("activeSessionId") as string;
    expect(newSessionId).toBeTruthy();
    expect(newSessionId).not.toBe(firstSessionId);
    expect(store.getCell(SESSION_TABLE_ID, newSessionId, "subtaskId")).toBe(
      ids[1],
    );
    // Switching marks NOTHING completed — distinct from completeSubtask.
    expect(store.getCell(SUBTASK_TABLE_ID, ids[0], "isCompleted")).toBe(false);
    expect(store.getCell(SUBTASK_TABLE_ID, ids[1], "isCompleted")).toBe(false);
  });
});

describe("useBreakdown.completeSubtask", () => {
  test("mid-list: marks completed, ends current session, starts new session on next incomplete subtask", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    const { result } = await renderBreakdown(testStore);

    await act(async () => {
      result.current.session.start("t1");
    });
    let ids: string[] = [];
    await act(async () => {
      ids = result.current.breakdown.createBreakdown("t1", [
        { title: "Part 1" },
        { title: "Part 2" },
      ]);
    });
    const firstSessionId = store.getValue("activeSessionId") as string;

    let outcome:
      | { lastSubtask: false; nextSubtaskId: string }
      | { lastSubtask: true }
      | undefined;
    await act(async () => {
      outcome = result.current.breakdown.completeSubtask(ids[0]);
    });

    // Subtask completed.
    expect(store.getCell(SUBTASK_TABLE_ID, ids[0], "isCompleted")).toBe(true);
    // Prior session ended (completed, not cancelled).
    expect(
      store.getCell(SESSION_TABLE_ID, firstSessionId, "completedAt"),
    ).toBeTruthy();
    expect(
      store.getCell(SESSION_TABLE_ID, firstSessionId, "cancelledAt"),
    ).toBeUndefined();
    // New session started on the next incomplete subtask.
    expect(outcome).toEqual({ lastSubtask: false, nextSubtaskId: ids[1] });
    const newSessionId = store.getValue("activeSessionId") as string;
    expect(newSessionId).toBeTruthy();
    expect(newSessionId).not.toBe(firstSessionId);
    expect(store.getCell(SESSION_TABLE_ID, newSessionId, "subtaskId")).toBe(
      ids[1],
    );
  });

  test("last incomplete: marks completed, ends session, signals last subtask, no parent auto-complete", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    const { result } = await renderBreakdown(testStore);

    await act(async () => {
      result.current.session.start("t1");
    });
    let ids: string[] = [];
    await act(async () => {
      ids = result.current.breakdown.createBreakdown("t1", [
        { title: "Part 1" },
        { title: "Part 2" },
      ]);
    });

    // Complete the first (advances to the second).
    await act(async () => {
      result.current.breakdown.completeSubtask(ids[0]);
    });
    const lastSessionId = store.getValue("activeSessionId") as string;

    let outcome:
      | { lastSubtask: false; nextSubtaskId: string }
      | { lastSubtask: true }
      | undefined;
    await act(async () => {
      outcome = result.current.breakdown.completeSubtask(ids[1]);
    });

    expect(store.getCell(SUBTASK_TABLE_ID, ids[1], "isCompleted")).toBe(true);
    expect(outcome).toEqual({ lastSubtask: true });
    // Session ended, none started.
    expect(store.getValue("activeSessionId")).toBe("");
    expect(
      store.getCell(SESSION_TABLE_ID, lastSessionId, "completedAt"),
    ).toBeTruthy();
    // Parent NOT auto-completed.
    expect(store.getCell("tasks", "t1", "isCompleted")).toBeUndefined();
  });
});
