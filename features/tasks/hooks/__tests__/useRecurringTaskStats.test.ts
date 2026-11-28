import { renderHook } from "@testing-library/react-native/pure";
import { createTestStore, testStoreWrapper } from "@/test-utils/testStore";
import { SESSION_TABLE_ID, SUB_SESSION_TABLE_ID } from "@/store";
import { useRecurringTaskStats } from "../useRecurringTaskStats";

function seedCompletedSession(
  store: ReturnType<typeof createTestStore>["store"],
  opts: {
    sessionId: string;
    taskId: string;
    completedAt: string;
    subSessions: { id: string; start: string; end: string }[];
  },
) {
  store.setRow(SESSION_TABLE_ID, opts.sessionId, {
    id: opts.sessionId,
    taskId: opts.taskId,
    completedAt: opts.completedAt,
  });
  for (const ss of opts.subSessions) {
    store.setRow(SUB_SESSION_TABLE_ID, ss.id, {
      id: ss.id,
      sessionId: opts.sessionId,
      start: ss.start,
      end: ss.end,
    });
  }
}

describe("useRecurringTaskStats", () => {
  test("returns null when no completed sessions exist for the task", async () => {
    const testStore = createTestStore();
    const { result } = await renderHook(
      () => useRecurringTaskStats("task-1", 25),
      { wrapper: testStoreWrapper(testStore) },
    );
    expect(result.current).toBeNull();
  });

  test("returns stats for a task with completed sessions", async () => {
    const testStore = createTestStore();
    // Seed a session completed in 20 minutes (1200 seconds)
    seedCompletedSession(testStore.store, {
      sessionId: "s1",
      taskId: "task-1",
      completedAt: "2026-01-01T12:20:00.000Z",
      subSessions: [
        {
          id: "ss1",
          start: "2026-01-01T12:00:00.000Z",
          end: "2026-01-01T12:20:00.000Z",
        },
      ],
    });

    const { result } = await renderHook(
      () => useRecurringTaskStats("task-1", 25),
      { wrapper: testStoreWrapper(testStore) },
    );

    expect(result.current).toEqual({
      avgMinutes: 20,
      beatCount: 1,
      totalCount: 1,
    });
  });

  test("only includes sessions for the given taskId", async () => {
    const testStore = createTestStore();
    // Session for task-1: 10 min
    seedCompletedSession(testStore.store, {
      sessionId: "s1",
      taskId: "task-1",
      completedAt: "2026-01-01T12:10:00.000Z",
      subSessions: [
        {
          id: "ss1",
          start: "2026-01-01T12:00:00.000Z",
          end: "2026-01-01T12:10:00.000Z",
        },
      ],
    });
    // Session for task-2: 30 min (should be excluded)
    seedCompletedSession(testStore.store, {
      sessionId: "s2",
      taskId: "task-2",
      completedAt: "2026-01-01T12:30:00.000Z",
      subSessions: [
        {
          id: "ss2",
          start: "2026-01-01T12:00:00.000Z",
          end: "2026-01-01T12:30:00.000Z",
        },
      ],
    });

    const { result } = await renderHook(
      () => useRecurringTaskStats("task-1", 25),
      { wrapper: testStoreWrapper(testStore) },
    );

    expect(result.current).toEqual({
      avgMinutes: 10,
      beatCount: 1,
      totalCount: 1,
    });
  });

  test("takes only the 5 most recent completed sessions", async () => {
    const testStore = createTestStore();
    // Seed 6 sessions, each 10 min except the oldest which is 60 min
    for (let i = 1; i <= 6; i++) {
      const durationMin = i === 1 ? 60 : 10; // oldest session is 60 min
      const baseTime = new Date(`2026-01-0${i}T12:00:00.000Z`);
      const endTime = new Date(baseTime.getTime() + durationMin * 60 * 1000);
      seedCompletedSession(testStore.store, {
        sessionId: `s${i}`,
        taskId: "task-1",
        completedAt: endTime.toISOString(),
        subSessions: [
          {
            id: `ss${i}`,
            start: baseTime.toISOString(),
            end: endTime.toISOString(),
          },
        ],
      });
    }

    const { result } = await renderHook(
      () => useRecurringTaskStats("task-1", 25),
      { wrapper: testStoreWrapper(testStore) },
    );

    // The 5 most recent are s2-s6 (all 10 min), s1 (60 min) should be excluded
    expect(result.current).toEqual({
      avgMinutes: 10,
      beatCount: 5,
      totalCount: 5,
    });
  });

  test("sums multiple sub-sessions per session", async () => {
    const testStore = createTestStore();
    // Session with two sub-sessions: 10 min + 5 min = 15 min total
    seedCompletedSession(testStore.store, {
      sessionId: "s1",
      taskId: "task-1",
      completedAt: "2026-01-01T12:15:00.000Z",
      subSessions: [
        {
          id: "ss1a",
          start: "2026-01-01T12:00:00.000Z",
          end: "2026-01-01T12:10:00.000Z",
        },
        {
          id: "ss1b",
          start: "2026-01-01T12:10:00.000Z",
          end: "2026-01-01T12:15:00.000Z",
        },
      ],
    });

    const { result } = await renderHook(
      () => useRecurringTaskStats("task-1", 25),
      { wrapper: testStoreWrapper(testStore) },
    );

    expect(result.current).toEqual({
      avgMinutes: 15,
      beatCount: 1,
      totalCount: 1,
    });
  });

  test("beat count reflects the current estimate", async () => {
    const testStore = createTestStore();
    // Two sessions: 10 min and 30 min
    seedCompletedSession(testStore.store, {
      sessionId: "s1",
      taskId: "task-1",
      completedAt: "2026-01-01T12:10:00.000Z",
      subSessions: [
        {
          id: "ss1",
          start: "2026-01-01T12:00:00.000Z",
          end: "2026-01-01T12:10:00.000Z",
        },
      ],
    });
    seedCompletedSession(testStore.store, {
      sessionId: "s2",
      taskId: "task-1",
      completedAt: "2026-01-02T12:30:00.000Z",
      subSessions: [
        {
          id: "ss2",
          start: "2026-01-02T12:00:00.000Z",
          end: "2026-01-02T12:30:00.000Z",
        },
      ],
    });

    // With estimate=25, only the 10 min session beats it
    const { result: result25 } = await renderHook(
      () => useRecurringTaskStats("task-1", 25),
      { wrapper: testStoreWrapper(testStore) },
    );
    expect(result25.current).toEqual({
      avgMinutes: 20,
      beatCount: 1,
      totalCount: 2,
    });

    // With estimate=35, both sessions beat it
    const { result: result35 } = await renderHook(
      () => useRecurringTaskStats("task-1", 35),
      { wrapper: testStoreWrapper(testStore) },
    );
    expect(result35.current).toEqual({
      avgMinutes: 20,
      beatCount: 2,
      totalCount: 2,
    });
  });

  test("ignores sessions without completedAt", async () => {
    const testStore = createTestStore();
    // Completed session
    seedCompletedSession(testStore.store, {
      sessionId: "s1",
      taskId: "task-1",
      completedAt: "2026-01-01T12:10:00.000Z",
      subSessions: [
        {
          id: "ss1",
          start: "2026-01-01T12:00:00.000Z",
          end: "2026-01-01T12:10:00.000Z",
        },
      ],
    });
    // Incomplete session (no completedAt)
    testStore.store.setRow(SESSION_TABLE_ID, "s2", {
      id: "s2",
      taskId: "task-1",
    });
    testStore.store.setRow(SUB_SESSION_TABLE_ID, "ss2", {
      id: "ss2",
      sessionId: "s2",
      start: "2026-01-02T12:00:00.000Z",
      end: "2026-01-02T13:00:00.000Z",
    });

    const { result } = await renderHook(
      () => useRecurringTaskStats("task-1", 25),
      { wrapper: testStoreWrapper(testStore) },
    );

    expect(result.current).toEqual({
      avgMinutes: 10,
      beatCount: 1,
      totalCount: 1,
    });
  });
});
