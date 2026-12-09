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
    occurrenceDate?: string;
    subSessions: { id: string; start: string; end: string }[];
  },
) {
  store.setRow(SESSION_TABLE_ID, opts.sessionId, {
    id: opts.sessionId,
    taskId: opts.taskId,
    completedAt: opts.completedAt,
    ...(opts.occurrenceDate ? { occurrenceDate: opts.occurrenceDate } : {}),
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

  describe("edge cases", () => {
    test("completed session whose only sub-session has no end counts as 0-second completion", async () => {
      const testStore = createTestStore();
      testStore.store.setRow(SESSION_TABLE_ID, "s1", {
        id: "s1",
        taskId: "task-1",
        completedAt: "2026-01-01T12:10:00.000Z",
      });
      testStore.store.setRow(SUB_SESSION_TABLE_ID, "ss1", {
        id: "ss1",
        sessionId: "s1",
        start: "2026-01-01T12:00:00.000Z",
        // no end — filtered out by the hook
      });

      const { result } = await renderHook(
        () => useRecurringTaskStats("task-1", 25),
        { wrapper: testStoreWrapper(testStore) },
      );

      // The running sub-session is excluded → 0s completion → avgMinutes: 0
      expect(result.current).toEqual({
        avgMinutes: 0,
        beatCount: 1,
        totalCount: 1,
      });
    });

    test("sub-session with end before start produces negative duration that always beats estimate", async () => {
      const testStore = createTestStore();
      seedCompletedSession(testStore.store, {
        sessionId: "s1",
        taskId: "task-1",
        completedAt: "2026-01-01T12:00:00.000Z",
        subSessions: [
          {
            id: "ss1",
            start: "2026-01-01T12:10:00.000Z",
            end: "2026-01-01T12:00:00.000Z", // 10 min before start
          },
        ],
      });

      const { result } = await renderHook(
        () => useRecurringTaskStats("task-1", 1),
        { wrapper: testStoreWrapper(testStore) },
      );

      // An end-before-start span clamps to 0s (session-rollups), and 0 beats
      // any positive estimate.
      expect(result.current!.beatCount).toBe(1);
    });

    test("session with empty string completedAt is excluded", async () => {
      const testStore = createTestStore();
      // Session with empty string completedAt (TinyBase string default)
      testStore.store.setRow(SESSION_TABLE_ID, "s1", {
        id: "s1",
        taskId: "task-1",
        completedAt: "",
      });
      testStore.store.setRow(SUB_SESSION_TABLE_ID, "ss1", {
        id: "ss1",
        sessionId: "s1",
        start: "2026-01-01T12:00:00.000Z",
        end: "2026-01-01T13:00:00.000Z",
      });

      const { result } = await renderHook(
        () => useRecurringTaskStats("task-1", 25),
        { wrapper: testStoreWrapper(testStore) },
      );

      expect(result.current).toBeNull();
    });

    test("6 sessions with identical completedAt: only 5 are included", async () => {
      const testStore = createTestStore();
      const sharedTimestamp = "2026-06-15T10:00:00.000Z";
      for (let i = 1; i <= 6; i++) {
        seedCompletedSession(testStore.store, {
          sessionId: `s${i}`,
          taskId: "task-1",
          completedAt: sharedTimestamp,
          subSessions: [
            {
              id: `ss${i}`,
              start: "2026-06-15T09:50:00.000Z",
              end: "2026-06-15T10:00:00.000Z", // 10 min each
            },
          ],
        });
      }

      const { result } = await renderHook(
        () => useRecurringTaskStats("task-1", 25),
        { wrapper: testStoreWrapper(testStore) },
      );

      expect(result.current!.totalCount).toBe(5);
      expect(result.current!.avgMinutes).toBe(10);
    });

    test("estimate of 0 minutes: all positive completions miss", async () => {
      const testStore = createTestStore();
      seedCompletedSession(testStore.store, {
        sessionId: "s1",
        taskId: "task-1",
        completedAt: "2026-01-01T12:10:00.000Z",
        subSessions: [
          {
            id: "ss1",
            start: "2026-01-01T12:00:00.000Z",
            end: "2026-01-01T12:10:00.000Z", // 10 min = 600s
          },
        ],
      });

      const { result } = await renderHook(
        () => useRecurringTaskStats("task-1", 0),
        { wrapper: testStoreWrapper(testStore) },
      );

      // 600s > 0 * 60 = 0s, so it's a miss
      expect(result.current!.beatCount).toBe(0);
    });
  });

  // The occurrence-scope change (see plan §4) must NOT alter stats: they are
  // deliberately cross-occurrence so the user can see history across every
  // completed instance of a recurring task.
  describe("spans all occurrences of a recurring task", () => {
    test("counts completed sessions from every occurrenceDate", async () => {
      const testStore = createTestStore();
      // Three completions of the same recurring task across three days.
      seedCompletedSession(testStore.store, {
        sessionId: "s1",
        taskId: "task-1",
        completedAt: "2026-12-06T12:10:00.000Z",
        occurrenceDate: "2026-12-06",
        subSessions: [
          {
            id: "ss1",
            start: "2026-12-06T12:00:00.000Z",
            end: "2026-12-06T12:10:00.000Z",
          },
        ],
      });
      seedCompletedSession(testStore.store, {
        sessionId: "s2",
        taskId: "task-1",
        completedAt: "2026-12-07T12:20:00.000Z",
        occurrenceDate: "2026-12-07",
        subSessions: [
          {
            id: "ss2",
            start: "2026-12-07T12:00:00.000Z",
            end: "2026-12-07T12:20:00.000Z",
          },
        ],
      });
      seedCompletedSession(testStore.store, {
        sessionId: "s3",
        taskId: "task-1",
        completedAt: "2026-12-08T12:30:00.000Z",
        occurrenceDate: "2026-12-08",
        subSessions: [
          {
            id: "ss3",
            start: "2026-12-08T12:00:00.000Z",
            end: "2026-12-08T12:30:00.000Z",
          },
        ],
      });

      const { result } = await renderHook(
        () => useRecurringTaskStats("task-1", 25),
        { wrapper: testStoreWrapper(testStore) },
      );

      // Every occurrence contributes, so totalCount reflects all three.
      expect(result.current!.totalCount).toBe(3);
      // avg = (10 + 20 + 30) / 3 = 20
      expect(result.current!.avgMinutes).toBe(20);
    });
  });
});
