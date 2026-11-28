import {
  act,
  mockAuthenticatedPost,
  renderTasksProvider,
} from "@/test-utils/tasksProviderHarness";
import { SESSION_TABLE_ID, SUB_SESSION_TABLE_ID } from "@/store";
import type { Store } from "tinybase/store";

// Spec user story 7: getIsActive, getTotalSessionsDuration and removeSession
// are stubs today (false / 0 / no-op). These tests state the domain behavior
// they should have, and fail until the stubs are implemented.

beforeEach(() => {
  mockAuthenticatedPost.mockReset();
  mockAuthenticatedPost.mockResolvedValue({});
});

afterEach(() => {
  jest.useRealTimers();
});

type SubSessionSeed = { id: string; start: string; end?: string };

/**
 * Makes `sessionId` the active session for `taskId` and gives it the listed
 * sub-sessions. Every sub-session is ended, so the timer is paused, unless
 * the last one listed has no `end`, in which case it is the running one.
 */
async function seedActiveSession(
  store: Store,
  {
    sessionId,
    taskId,
    subSessions,
  }: { sessionId: string; taskId: string; subSessions: SubSessionSeed[] },
) {
  await act(() => {
    store.setRow(SESSION_TABLE_ID, sessionId, { taskId });
    for (const { id, start, end } of subSessions) {
      store.setRow(SUB_SESSION_TABLE_ID, id, {
        sessionId,
        start,
        ...(end ? { end } : {}),
      });
    }
    const running = subSessions.find((s) => !s.end);
    store.setValues({
      activeTaskId: taskId,
      activeSessionId: sessionId,
      activeSubSessionId: running?.id ?? "",
      isTimerPaused: !running,
    });
  });
}

/** A finished session for another task, which must never leak into the active one. */
function seedOtherSession(store: Store) {
  store.setRow(SESSION_TABLE_ID, "other-session", { taskId: "other-task" });
  store.setRow(SUB_SESSION_TABLE_ID, "other-sub", {
    sessionId: "other-session",
    start: "2026-11-28T08:00:00.000Z",
    end: "2026-11-28T09:00:00.000Z",
  });
}

describe("getIsActive", () => {
  test("is false when there is no active session", async () => {
    const { ctx } = await renderTasksProvider();

    expect(ctx().getIsActive()).toBe(false);
  });

  test("is true once a task is started and its sub-session is running", async () => {
    const { ctx } = await renderTasksProvider();

    await act(() => ctx().startTask("task-1"));

    expect(ctx().getIsActive()).toBe(true);
  });

  // Sub-Session (GLOSSARY): pausing ends the current sub-session.
  test("is false while the session is paused", async () => {
    const { ctx } = await renderTasksProvider();
    await act(() => ctx().startTask("task-1"));

    await act(() => ctx().toggleIsTaskPaused());

    expect(ctx().getIsActive()).toBe(false);
  });

  // Sub-Session (GLOSSARY): resuming starts a new sub-session.
  test("is true again after the session is resumed", async () => {
    const { ctx } = await renderTasksProvider();
    await act(() => ctx().startTask("task-1"));
    await act(() => ctx().toggleIsTaskPaused());

    await act(() => ctx().toggleIsTaskPaused());

    expect(ctx().getIsActive()).toBe(true);
  });
});

describe("getTotalSessionsDuration", () => {
  test("is 0 when there is no active session", async () => {
    const { ctx, store } = await renderTasksProvider();
    await act(() => seedOtherSession(store));

    expect(ctx().getTotalSessionsDuration()).toBe(0);
  });

  // Completion Time (GLOSSARY): sum of sub-session durations, excluding pauses.
  test("sums the active session's sub-sessions in seconds, excluding the pause between them", async () => {
    const { ctx, store } = await renderTasksProvider();
    await seedActiveSession(store, {
      sessionId: "session-1",
      taskId: "task-1",
      subSessions: [
        // 10 minutes of work, a 5 minute pause, then 5 more minutes of work.
        {
          id: "sub-1",
          start: "2026-11-28T10:00:00.000Z",
          end: "2026-11-28T10:10:00.000Z",
        },
        {
          id: "sub-2",
          start: "2026-11-28T10:15:00.000Z",
          end: "2026-11-28T10:20:00.000Z",
        },
      ],
    });

    expect(ctx().getTotalSessionsDuration()).toBe(900);
  });

  test("ignores sub-sessions that belong to other sessions", async () => {
    const { ctx, store } = await renderTasksProvider();
    await act(() => seedOtherSession(store));
    await seedActiveSession(store, {
      sessionId: "session-1",
      taskId: "task-1",
      subSessions: [
        {
          id: "sub-1",
          start: "2026-11-28T10:00:00.000Z",
          end: "2026-11-28T10:10:00.000Z",
        },
      ],
    });

    expect(ctx().getTotalSessionsDuration()).toBe(600);
  });

  test("counts the running sub-session up to the current time", async () => {
    const { ctx, store } = await renderTasksProvider();
    await seedActiveSession(store, {
      sessionId: "session-1",
      taskId: "task-1",
      subSessions: [
        {
          id: "sub-1",
          start: "2026-11-28T10:00:00.000Z",
          end: "2026-11-28T10:10:00.000Z",
        },
        { id: "sub-2", start: "2026-11-28T10:15:00.000Z" },
      ],
    });
    // Fake only the clock so React and the store keep their real scheduling.
    jest.useFakeTimers({
      now: new Date("2026-11-28T10:17:30.000Z"),
      doNotFake: [
        "nextTick",
        "queueMicrotask",
        "setImmediate",
        "clearImmediate",
        "setTimeout",
        "clearTimeout",
        "setInterval",
        "clearInterval",
        "requestAnimationFrame",
        "cancelAnimationFrame",
        "requestIdleCallback",
        "cancelIdleCallback",
      ],
    });

    // 10:00 of finished work plus 2:30 of the running sub-session.
    expect(ctx().getTotalSessionsDuration()).toBe(750);
  });
});

describe("removeSession", () => {
  // TaskTimer lists the active session's sub-sessions sorted by start
  // (ascending) and passes the list index to removeSession.
  const threeSubSessions: SubSessionSeed[] = [
    // Inserted out of chronological order so the index cannot just be row order.
    {
      id: "sub-late",
      start: "2026-11-28T10:30:00.000Z",
      end: "2026-11-28T10:40:00.000Z",
    },
    {
      id: "sub-early",
      start: "2026-11-28T10:00:00.000Z",
      end: "2026-11-28T10:10:00.000Z",
    },
    {
      id: "sub-middle",
      start: "2026-11-28T10:15:00.000Z",
      end: "2026-11-28T10:20:00.000Z",
    },
  ];

  test("deletes the active session's sub-session at that chronological index", async () => {
    const { ctx, store } = await renderTasksProvider();
    await seedActiveSession(store, {
      sessionId: "session-1",
      taskId: "task-1",
      subSessions: threeSubSessions,
    });

    await act(() => ctx().removeSession(1));

    expect(store.hasRow(SUB_SESSION_TABLE_ID, "sub-middle")).toBe(false);
    expect(store.hasRow(SUB_SESSION_TABLE_ID, "sub-early")).toBe(true);
    expect(store.hasRow(SUB_SESSION_TABLE_ID, "sub-late")).toBe(true);
  });

  test("index 0 is the earliest sub-session", async () => {
    const { ctx, store } = await renderTasksProvider();
    await seedActiveSession(store, {
      sessionId: "session-1",
      taskId: "task-1",
      subSessions: threeSubSessions,
    });

    await act(() => ctx().removeSession(0));

    expect(store.hasRow(SUB_SESSION_TABLE_ID, "sub-early")).toBe(false);
    expect(store.hasRow(SUB_SESSION_TABLE_ID, "sub-middle")).toBe(true);
    expect(store.hasRow(SUB_SESSION_TABLE_ID, "sub-late")).toBe(true);
  });

  test("keeps the session itself and other sessions' sub-sessions", async () => {
    const { ctx, store } = await renderTasksProvider();
    await act(() => seedOtherSession(store));
    await seedActiveSession(store, {
      sessionId: "session-1",
      taskId: "task-1",
      subSessions: threeSubSessions,
    });

    await act(() => ctx().removeSession(0));

    expect(store.hasRow(SESSION_TABLE_ID, "session-1")).toBe(true);
    expect(store.getValue("activeSessionId")).toBe("session-1");
    expect(store.hasRow(SUB_SESSION_TABLE_ID, "other-sub")).toBe(true);
  });

  // Completion Time (GLOSSARY) is the sum of the session's sub-sessions, so a
  // removed sub-session no longer counts toward it.
  test("the removed sub-session no longer counts toward the session's duration", async () => {
    const { ctx, store } = await renderTasksProvider();
    await seedActiveSession(store, {
      sessionId: "session-1",
      taskId: "task-1",
      subSessions: threeSubSessions,
    });

    await act(() => ctx().removeSession(2));

    // sub-late (10 min) removed; 10 min + 5 min remain.
    expect(ctx().getTotalSessionsDuration()).toBe(900);
  });
});
