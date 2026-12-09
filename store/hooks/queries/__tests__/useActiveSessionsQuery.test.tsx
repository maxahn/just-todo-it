import { act, renderHook } from "@testing-library/react-native";
import type { Store } from "tinybase/store";
import { useResultTable } from "tinybase/ui-react";
import { createTestStore, testStoreWrapper } from "@/test-utils/testStore";
import {
  SESSION_TABLE_ID,
  SUB_SESSION_TABLE_ID,
  TASK_TABLE_ID,
} from "@/store";
import {
  useActiveSessionsQuery,
  useActiveSubSessionsQuery,
  useActiveSubSessionsTable,
  useActiveTaskSessionsTable,
} from "@/store/hooks/queries/useActiveSessionsQuery";

function addSession(
  store: Store,
  sessionId: string,
  taskId: string,
  occurrenceDate?: string,
) {
  store.setRow(SESSION_TABLE_ID, sessionId, {
    id: sessionId,
    taskId,
    ...(occurrenceDate ? { occurrenceDate } : {}),
  });
}

function addTask(store: Store, taskId: string, dueDate?: string) {
  store.setRow(TASK_TABLE_ID, taskId, {
    id: taskId,
    content: taskId,
    ...(dueDate ? { dueDate } : {}),
  });
}

function addSubSession(
  store: Store,
  subSessionId: string,
  sessionId: string,
  start: string,
  end?: string,
) {
  store.setRow(SUB_SESSION_TABLE_ID, subSessionId, {
    id: subSessionId,
    sessionId,
    start,
    ...(end ? { end } : {}),
  });
}

/**
 * Two tasks, each with Sessions made of Sub-Sessions:
 *   task-1: session s1 (sub-sessions ss1 paused, ss2 running), session s2 (ss3)
 *   task-2: session s3 (ss4)
 */
function seedTwoTasks(store: Store) {
  addSession(store, "s1", "task-1");
  addSession(store, "s2", "task-1");
  addSession(store, "s3", "task-2");
  addSubSession(
    store,
    "ss1",
    "s1",
    "2025-01-01T09:00:00.000Z",
    "2025-01-01T09:10:00.000Z",
  );
  addSubSession(store, "ss2", "s1", "2025-01-01T09:15:00.000Z");
  addSubSession(
    store,
    "ss3",
    "s2",
    "2025-01-02T09:00:00.000Z",
    "2025-01-02T09:30:00.000Z",
  );
  addSubSession(
    store,
    "ss4",
    "s3",
    "2025-01-01T10:00:00.000Z",
    "2025-01-01T10:20:00.000Z",
  );
}

describe("useActiveTaskSessionsTable (by task ID)", () => {
  test("returns only the sub-sessions of the task's sessions, each tagged with the task", async () => {
    const testStore = createTestStore();
    seedTwoTasks(testStore.store);

    const { result } = await renderHook(
      () => useActiveTaskSessionsTable("task-1"),
      { wrapper: testStoreWrapper(testStore) },
    );

    expect(Object.keys(result.current).sort()).toEqual(["ss1", "ss2", "ss3"]);
    for (const row of Object.values(result.current)) {
      expect(row.taskId).toBe("task-1");
    }
    expect(result.current.ss1).toMatchObject({
      sessionId: "s1",
      start: "2025-01-01T09:00:00.000Z",
      end: "2025-01-01T09:10:00.000Z",
    });
    expect(result.current.ss2).toMatchObject({
      sessionId: "s1",
      start: "2025-01-01T09:15:00.000Z",
    });
    expect(result.current.ss2.end).toBeUndefined();
  });

  test("returns nothing for a task with no sessions", async () => {
    const testStore = createTestStore();
    seedTwoTasks(testStore.store);

    const { result } = await renderHook(
      () => useActiveTaskSessionsTable("task-without-sessions"),
      { wrapper: testStoreWrapper(testStore) },
    );

    expect(result.current).toEqual({});
  });

  test("includes a sub-session added after the hook mounted", async () => {
    const testStore = createTestStore();
    seedTwoTasks(testStore.store);
    const { result } = await renderHook(
      () => useActiveTaskSessionsTable("task-2"),
      { wrapper: testStoreWrapper(testStore) },
    );

    await act(() => {
      addSubSession(testStore.store, "ss5", "s3", "2025-01-01T10:30:00.000Z");
    });

    expect(Object.keys(result.current).sort()).toEqual(["ss4", "ss5"]);
  });

  test("follows the task ID when it changes", async () => {
    const testStore = createTestStore();
    seedTwoTasks(testStore.store);
    const { result, rerender } = await renderHook(
      ({ taskId }: { taskId: string }) => useActiveTaskSessionsTable(taskId),
      {
        wrapper: testStoreWrapper(testStore),
        initialProps: { taskId: "task-1" },
      },
    );

    await rerender({ taskId: "task-2" });

    expect(Object.keys(result.current)).toEqual(["ss4"]);
  });
});

describe("useActiveTaskSessionsTable (occurrence scope)", () => {
  // A recurring task (same task.id across occurrences, Todoist advances
  // task.dueDate on each completion). Sessions must only surface for the
  // task's CURRENT occurrence; sessions from prior occurrences remain in
  // the store but are hidden from the per-task query.
  test("hides sessions whose occurrenceDate does not match the task's current dueDate", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    // Task currently in its 2026-12-08 occurrence.
    addTask(store, "t-recurring", "2026-12-08");
    // Prior occurrence's session + sub-session — these should be filtered out.
    addSession(store, "s-prior", "t-recurring", "2026-12-07");
    addSubSession(
      store,
      "ss-prior",
      "s-prior",
      "2026-12-07T09:00:00.000Z",
      "2026-12-07T09:25:00.000Z",
    );
    // Current occurrence's session + sub-session.
    addSession(store, "s-now", "t-recurring", "2026-12-08");
    addSubSession(store, "ss-now", "s-now", "2026-12-08T09:00:00.000Z");

    const { result } = await renderHook(
      () => useActiveTaskSessionsTable("t-recurring"),
      { wrapper: testStoreWrapper(testStore) },
    );

    expect(Object.keys(result.current)).toEqual(["ss-now"]);
  });

  test("hides pre-migration sessions (no occurrenceDate cell) when task has a dueDate", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    addTask(store, "t-recurring", "2026-12-08");
    // Pre-migration: no occurrenceDate on the session row.
    addSession(store, "s-legacy", "t-recurring");
    addSubSession(
      store,
      "ss-legacy",
      "s-legacy",
      "2026-11-01T09:00:00.000Z",
      "2026-11-01T09:25:00.000Z",
    );

    const { result } = await renderHook(
      () => useActiveTaskSessionsTable("t-recurring"),
      { wrapper: testStoreWrapper(testStore) },
    );

    expect(result.current).toEqual({});
  });

  test("a non-recurring task with no dueDate shows sessions with no occurrenceDate", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    addTask(store, "t-adhoc"); // no dueDate
    addSession(store, "s-adhoc", "t-adhoc"); // no occurrenceDate
    addSubSession(store, "ss-adhoc", "s-adhoc", "2026-12-08T10:00:00.000Z");

    const { result } = await renderHook(
      () => useActiveTaskSessionsTable("t-adhoc"),
      { wrapper: testStoreWrapper(testStore) },
    );

    expect(Object.keys(result.current)).toEqual(["ss-adhoc"]);
  });

  test("updates to the new occurrence when the task's dueDate advances", async () => {
    const testStore = createTestStore();
    const { store } = testStore;
    addTask(store, "t-recurring", "2026-12-07");
    addSession(store, "s-dec7", "t-recurring", "2026-12-07");
    addSubSession(
      store,
      "ss-dec7",
      "s-dec7",
      "2026-12-07T09:00:00.000Z",
      "2026-12-07T09:25:00.000Z",
    );

    const { result } = await renderHook(
      () => useActiveTaskSessionsTable("t-recurring"),
      { wrapper: testStoreWrapper(testStore) },
    );
    // Current occurrence is 12-07, so we see that sub-session.
    expect(Object.keys(result.current)).toEqual(["ss-dec7"]);

    // Simulate the sync advancing the recurring task's dueDate on completion.
    await act(() => {
      store.setCell(TASK_TABLE_ID, "t-recurring", "dueDate", "2026-12-08");
    });

    // The 12-07 session now belongs to the prior occurrence → hidden.
    expect(result.current).toEqual({});
  });
});

describe("useActiveSubSessionsTable (by session ID)", () => {
  test("returns only the sub-sessions of that session", async () => {
    const testStore = createTestStore();
    seedTwoTasks(testStore.store);

    const { result } = await renderHook(() => useActiveSubSessionsTable("s1"), {
      wrapper: testStoreWrapper(testStore),
    });

    expect(Object.keys(result.current).sort()).toEqual(["ss1", "ss2"]);
    for (const row of Object.values(result.current)) {
      expect(row.sessionId).toBe("s1");
    }
    expect(result.current.ss1).toMatchObject({
      start: "2025-01-01T09:00:00.000Z",
      end: "2025-01-01T09:10:00.000Z",
    });
  });

  test("returns nothing for a session with no sub-sessions", async () => {
    const testStore = createTestStore();
    seedTwoTasks(testStore.store);
    addSession(testStore.store, "s-empty", "task-2");

    const { result } = await renderHook(
      () => useActiveSubSessionsTable("s-empty"),
      { wrapper: testStoreWrapper(testStore) },
    );

    expect(result.current).toEqual({});
  });

  test("includes a sub-session added after the hook mounted (e.g. on resume)", async () => {
    const testStore = createTestStore();
    seedTwoTasks(testStore.store);
    const { result } = await renderHook(() => useActiveSubSessionsTable("s1"), {
      wrapper: testStoreWrapper(testStore),
    });

    await act(() => {
      addSubSession(testStore.store, "ss6", "s1", "2025-01-01T09:40:00.000Z");
    });

    expect(Object.keys(result.current).sort()).toEqual(["ss1", "ss2", "ss6"]);
  });

  test("follows the session ID when it changes", async () => {
    const testStore = createTestStore();
    seedTwoTasks(testStore.store);
    const { result, rerender } = await renderHook(
      ({ sessionId }: { sessionId: string }) =>
        useActiveSubSessionsTable(sessionId),
      {
        wrapper: testStoreWrapper(testStore),
        initialProps: { sessionId: "s1" },
      },
    );

    await rerender({ sessionId: "s2" });

    expect(Object.keys(result.current)).toEqual(["ss3"]);
  });
});

describe("useActiveSessionsQuery and useActiveSubSessionsQuery together", () => {
  // A task ID and a session ID can be the same string (both hooks default to
  // "" before anything is active, and TinyBase addRow IDs are short counters).
  // Each hook must still return its own result: the task's sub-sessions for
  // the sessions query, the session's sub-sessions for the sub-sessions query.
  function seedSharedId(store: Store) {
    // Task "x" has session "s-of-x" with sub-session "ss-task".
    addSession(store, "s-of-x", "x");
    addSubSession(store, "ss-task", "s-of-x", "2025-01-01T09:00:00.000Z");
    // Session "x" (belonging to another task) has sub-session "ss-session".
    addSession(store, "x", "task-other");
    addSubSession(store, "ss-session", "x", "2025-01-01T11:00:00.000Z");
  }

  test("each query keeps its own results when the IDs share a value", async () => {
    const testStore = createTestStore();
    seedSharedId(testStore.store);

    const { result } = await renderHook(
      () => {
        const sessionsQueryId = useActiveSessionsQuery("x");
        const subSessionsQueryId = useActiveSubSessionsQuery("x");
        return {
          taskSubSessions: useResultTable(sessionsQueryId),
          sessionSubSessions: useResultTable(subSessionsQueryId),
        };
      },
      { wrapper: testStoreWrapper(testStore) },
    );

    expect(Object.keys(result.current.taskSubSessions)).toEqual(["ss-task"]);
    expect(Object.keys(result.current.sessionSubSessions)).toEqual([
      "ss-session",
    ]);
  });
});
