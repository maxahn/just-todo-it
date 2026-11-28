import { act, createTestStore } from "@/test-utils/tasksProviderHarness";
import React from "react";
import { renderHook } from "@testing-library/react-native";
import type { Store } from "tinybase/store";
import type { Queries } from "tinybase/queries";
import { Provider as TinyBaseProvider } from "tinybase/ui-react";
import { SESSION_TABLE_ID, SUB_SESSION_TABLE_ID } from "@/store";
import {
  useActiveSessionsQuery,
  useActiveSubSessionsQuery,
  useActiveSubSessionsTable,
  useActiveTaskSessionsTable,
} from "@/store/hooks/queries/useActiveSessionsQuery";
import { useResultTable } from "tinybase/ui-react";

type TestStore = { store: Store; queries: Queries };

function wrapperFor({ store, queries }: TestStore) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <TinyBaseProvider store={store} queries={queries}>
        {children}
      </TinyBaseProvider>
    );
  };
}

function addSession(store: Store, sessionId: string, taskId: string) {
  store.setRow(SESSION_TABLE_ID, sessionId, { id: sessionId, taskId });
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

describe("useActiveSessionsQuery (by task ID)", () => {
  test("returns only the sub-sessions of the task's sessions, each tagged with the task", async () => {
    const testStore = createTestStore();
    seedTwoTasks(testStore.store);

    const { result } = await renderHook(
      () => useActiveTaskSessionsTable("task-1"),
      { wrapper: wrapperFor(testStore) },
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
      { wrapper: wrapperFor(testStore) },
    );

    expect(result.current).toEqual({});
  });

  test("includes a sub-session added after the hook mounted", async () => {
    const testStore = createTestStore();
    seedTwoTasks(testStore.store);
    const { result } = await renderHook(
      () => useActiveTaskSessionsTable("task-2"),
      { wrapper: wrapperFor(testStore) },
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
      { wrapper: wrapperFor(testStore), initialProps: { taskId: "task-1" } },
    );

    await rerender({ taskId: "task-2" });

    expect(Object.keys(result.current)).toEqual(["ss4"]);
  });
});

describe("useActiveSubSessionsQuery (by session ID)", () => {
  test("returns only the sub-sessions of that session", async () => {
    const testStore = createTestStore();
    seedTwoTasks(testStore.store);

    const { result } = await renderHook(() => useActiveSubSessionsTable("s1"), {
      wrapper: wrapperFor(testStore),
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
      { wrapper: wrapperFor(testStore) },
    );

    expect(result.current).toEqual({});
  });

  test("includes a sub-session added after the hook mounted (e.g. on resume)", async () => {
    const testStore = createTestStore();
    seedTwoTasks(testStore.store);
    const { result } = await renderHook(() => useActiveSubSessionsTable("s1"), {
      wrapper: wrapperFor(testStore),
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
      { wrapper: wrapperFor(testStore), initialProps: { sessionId: "s1" } },
    );

    await rerender({ sessionId: "s2" });

    expect(Object.keys(result.current)).toEqual(["ss3"]);
  });
});

describe("using both queries at once", () => {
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

  test("a task ID and a session ID with the same value get distinct query IDs", async () => {
    const testStore = createTestStore();
    seedSharedId(testStore.store);

    const { result } = await renderHook(
      () => ({
        sessionsQueryId: useActiveSessionsQuery("x"),
        subSessionsQueryId: useActiveSubSessionsQuery("x"),
      }),
      { wrapper: wrapperFor(testStore) },
    );

    expect(result.current.sessionsQueryId).not.toBe(
      result.current.subSessionsQueryId,
    );
  });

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
      { wrapper: wrapperFor(testStore) },
    );

    expect(Object.keys(result.current.taskSubSessions)).toEqual(["ss-task"]);
    expect(Object.keys(result.current.sessionSubSessions)).toEqual([
      "ss-session",
    ]);
  });
});
