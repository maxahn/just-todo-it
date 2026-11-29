import {
  act,
  renderTasksProvider,
  resetTodoistApiMocks,
  seedTask,
} from "@/test-utils/tasksProviderHarness";
import { SESSION_TABLE_ID, SUB_SESSION_TABLE_ID } from "@/store";
import type { Store } from "tinybase/store";

beforeEach(resetTodoistApiMocks);

const subSessionIdsOf = (store: Store, sessionId: string) =>
  store
    .getRowIds(SUB_SESSION_TABLE_ID)
    .filter(
      (id) =>
        store.getCell(SUB_SESSION_TABLE_ID, id, "sessionId") === sessionId,
    );

/** Runs `fn` inside act() and returns what it threw (undefined if nothing). */
const errorFrom = async (fn: () => void) => {
  let error: unknown;
  await act(async () => {
    try {
      fn();
    } catch (e) {
      error = e;
    }
  });
  return error;
};

/** Starts "task-1" and pauses its timer, ending the first sub-session. */
const startAndPause = async () => {
  const { ctx, store } = await renderTasksProvider();
  await act(() => ctx().startTask("task-1"));
  const sessionId = store.getValue("activeSessionId") as string;
  const firstSubSessionId = store.getValue("activeSubSessionId") as string;
  await act(() => ctx().toggleIsTaskPaused());
  return { ctx, store, sessionId, firstSubSessionId };
};

describe("cancelSession", () => {
  test("deletes the session and its sub-session and clears the active session", async () => {
    const { ctx, store } = await renderTasksProvider();
    await act(() => ctx().startTask("task-1"));
    const sessionId = store.getValue("activeSessionId") as string;

    await act(() => ctx().cancelSession());

    expect(store.hasRow(SESSION_TABLE_ID, sessionId)).toBe(false);
    expect(subSessionIdsOf(store, sessionId)).toEqual([]);
    expect(store.getValue("activeSessionId")).toBe("");
    expect(store.getValue("activeSubSessionId")).toBe("");
  });

  test("preserves completed sub-sessions from earlier pauses and resumes", async () => {
    const { ctx, store } = await renderTasksProvider();
    await act(() => ctx().startTask("task-1"));
    const sessionId = store.getValue("activeSessionId") as string;
    // pause/resume twice → 2 completed sub-sessions + 1 active
    await act(() => ctx().toggleIsTaskPaused());
    await act(() => ctx().toggleIsTaskPaused());
    await act(() => ctx().toggleIsTaskPaused());
    await act(() => ctx().toggleIsTaskPaused());
    expect(subSessionIdsOf(store, sessionId)).toHaveLength(3);

    await act(() => ctx().cancelSession());

    const remaining = subSessionIdsOf(store, sessionId);
    expect(remaining).toHaveLength(2);
    for (const id of remaining) {
      expect(store.getCell(SUB_SESSION_TABLE_ID, id, "end")).toEqual(
        expect.any(String),
      );
    }
    expect(store.hasRow(SESSION_TABLE_ID, sessionId)).toBe(true);
  });

  // Stale-snapshot race: a sub-session created after the provider's last
  // render (here: resume, then cancel, before React re-renders) must still be
  // deleted, but completed sub-sessions from earlier pauses are preserved.
  test("deletes incomplete sub-session started in the same tick as cancel, preserves completed ones", async () => {
    const { ctx, store } = await renderTasksProvider();
    await act(() => ctx().startTask("task-1"));
    const sessionId = store.getValue("activeSessionId") as string;
    await act(() => ctx().toggleIsTaskPaused());

    await act(() => {
      const sameRender = ctx();
      sameRender.toggleIsTaskPaused(); // resume: starts a new sub-session
      sameRender.cancelSession();
    });

    const remaining = subSessionIdsOf(store, sessionId);
    expect(remaining).toHaveLength(1);
    expect(store.getCell(SUB_SESSION_TABLE_ID, remaining[0], "end")).toEqual(
      expect.any(String),
    );
  });

  test("deletes a sub-session added to the store since the provider last rendered", async () => {
    const { ctx, store } = await renderTasksProvider();
    await act(() => ctx().startTask("task-1"));
    const sessionId = store.getValue("activeSessionId") as string;

    await act(() => {
      const sameRender = ctx();
      store.addRow(SUB_SESSION_TABLE_ID, {
        sessionId,
        start: new Date().toISOString(),
      });
      sameRender.cancelSession();
    });

    expect(subSessionIdsOf(store, sessionId)).toEqual([]);
  });

  test("preserves the session row when completed sub-sessions exist", async () => {
    const { ctx, store } = await renderTasksProvider();
    await act(() => ctx().startTask("task-1"));
    const sessionId = store.getValue("activeSessionId") as string;
    await act(() => ctx().toggleIsTaskPaused()); // completes sub-session 1
    await act(() => ctx().toggleIsTaskPaused()); // starts sub-session 2

    await act(() => ctx().cancelSession());

    expect(store.hasRow(SESSION_TABLE_ID, sessionId)).toBe(true);
    const remaining = subSessionIdsOf(store, sessionId);
    expect(remaining).toHaveLength(1);
    expect(store.getCell(SUB_SESSION_TABLE_ID, remaining[0], "end")).toEqual(
      expect.any(String),
    );
  });

  test("deletes session row when no completed sub-sessions exist", async () => {
    const { ctx, store } = await renderTasksProvider();
    await act(() => ctx().startTask("task-1"));
    const sessionId = store.getValue("activeSessionId") as string;

    await act(() => ctx().cancelSession());

    expect(store.hasRow(SESSION_TABLE_ID, sessionId)).toBe(false);
    expect(subSessionIdsOf(store, sessionId)).toEqual([]);
  });

  test("sets cancelledAt on the preserved session row", async () => {
    const { ctx, store } = await renderTasksProvider();
    await act(() => ctx().startTask("task-1"));
    const sessionId = store.getValue("activeSessionId") as string;
    await act(() => ctx().toggleIsTaskPaused()); // completes sub-session 1
    await act(() => ctx().toggleIsTaskPaused()); // starts sub-session 2

    await act(() => ctx().cancelSession());

    expect(store.getCell(SESSION_TABLE_ID, sessionId, "cancelledAt")).toEqual(
      expect.any(String),
    );
  });

  test("does not set cancelledAt when session row is deleted (no completed sub-sessions)", async () => {
    const { ctx, store } = await renderTasksProvider();
    await act(() => ctx().startTask("task-1"));
    const sessionId = store.getValue("activeSessionId") as string;

    await act(() => ctx().cancelSession());

    expect(store.hasRow(SESSION_TABLE_ID, sessionId)).toBe(false);
  });

  test("resets isTimerPaused when cancelling a paused session", async () => {
    const { ctx, store } = await startAndPause();
    expect(ctx().isTimerPaused).toBe(true);

    await act(() => ctx().cancelSession());

    expect(ctx().isTimerPaused).toBe(false);
  });

  test("keeps the sub-sessions of other sessions", async () => {
    const { ctx, store } = await renderTasksProvider();
    await act(() => ctx().startTask("task-1"));
    const keptSessionId = store.getValue("activeSessionId") as string;
    await act(() => ctx().finishSession());
    await act(() => ctx().startTask("task-2"));

    await act(() => ctx().cancelSession());

    expect(store.hasRow(SESSION_TABLE_ID, keptSessionId)).toBe(true);
    expect(subSessionIdsOf(store, keptSessionId)).toHaveLength(1);
  });

  test("with no active session, fails explicitly and leaves the store untouched", async () => {
    const { ctx, store } = await renderTasksProvider();
    const before = store.getTables();

    const error = await errorFrom(() => ctx().cancelSession());

    expect(error).toEqual(new Error("No active session"));
    expect(store.getTables()).toEqual(before);
  });
});

describe("toggleIsTaskPaused", () => {
  test("pausing a running session ends its current sub-session and marks the timer paused", async () => {
    const { ctx, store, sessionId, firstSubSessionId } = await startAndPause();

    expect(
      store.getCell(SUB_SESSION_TABLE_ID, firstSubSessionId, "end"),
    ).toEqual(expect.any(String));
    expect(store.getValue("activeSubSessionId")).toBe("");
    expect(store.getValue("activeSessionId")).toBe(sessionId);
    expect(ctx().isTimerPaused).toBe(true);
  });

  test("resuming starts a new running sub-session in the same session", async () => {
    const { ctx, store, sessionId, firstSubSessionId } = await startAndPause();

    await act(() => ctx().toggleIsTaskPaused());

    const resumedSubSessionId = store.getValue("activeSubSessionId") as string;
    expect(resumedSubSessionId).not.toBe("");
    expect(resumedSubSessionId).not.toBe(firstSubSessionId);
    const resumed = store.getRow(SUB_SESSION_TABLE_ID, resumedSubSessionId);
    expect(resumed.sessionId).toBe(sessionId);
    expect(typeof resumed.start).toBe("string");
    expect(resumed.end).toBeUndefined();
    expect(store.getValue("activeSessionId")).toBe(sessionId);
    expect(ctx().isTimerPaused).toBe(false);
  });

  test("resuming leaves the paused sub-session ended", async () => {
    const { ctx, store, firstSubSessionId } = await startAndPause();
    const firstEnd = store.getCell(
      SUB_SESSION_TABLE_ID,
      firstSubSessionId,
      "end",
    );

    await act(() => ctx().toggleIsTaskPaused());

    expect(store.getCell(SUB_SESSION_TABLE_ID, firstSubSessionId, "end")).toBe(
      firstEnd,
    );
  });

  test("pausing again after resuming ends the resumed sub-session, leaving no sub-session running", async () => {
    const { ctx, store, sessionId } = await startAndPause();
    await act(() => ctx().toggleIsTaskPaused());

    await act(() => ctx().toggleIsTaskPaused());

    const subSessionIds = subSessionIdsOf(store, sessionId);
    expect(subSessionIds).toHaveLength(2);
    for (const id of subSessionIds) {
      expect(store.getCell(SUB_SESSION_TABLE_ID, id, "end")).toEqual(
        expect.any(String),
      );
    }
    expect(ctx().isTimerPaused).toBe(true);
  });

  test("with no active session, fails explicitly and leaves the store untouched", async () => {
    const { ctx, store } = await renderTasksProvider();
    const before = store.getTables();

    const error = await errorFrom(() => ctx().toggleIsTaskPaused());

    expect(error).toEqual(new Error("No active session"));
    expect(store.getTables()).toEqual(before);
    expect(ctx().isTimerPaused).toBe(false);
  });

  // A cancelled session must not hand its paused state to the next session:
  // the next startTask begins a running sub-session, so the timer must show
  // running, or the next toggle "resumes" and starts a second running
  // sub-session alongside it.
  test("cancelling a paused session does not leave the next session paused", async () => {
    const { ctx } = await startAndPause();
    await act(() => ctx().cancelSession());

    await act(() => ctx().startTask("task-2"));

    expect(ctx().isTimerPaused).toBe(false);
  });
});

describe("finishSession", () => {
  test("ends the running sub-session and clears the active session", async () => {
    const { ctx, store } = await renderTasksProvider();
    await act(() => ctx().startTask("task-1"));
    const sessionId = store.getValue("activeSessionId") as string;
    const subSessionId = store.getValue("activeSubSessionId") as string;

    await act(() => ctx().finishSession());

    expect(store.hasRow(SESSION_TABLE_ID, sessionId)).toBe(true);
    expect(store.getCell(SUB_SESSION_TABLE_ID, subSessionId, "end")).toEqual(
      expect.any(String),
    );
    expect(store.getValue("activeSessionId")).toBe("");
    expect(store.getValue("activeSubSessionId")).toBe("");
  });

  describe("with no active sub-session (timer paused)", () => {
    test("fails explicitly", async () => {
      const { ctx } = await startAndPause();

      const error = await errorFrom(() => ctx().finishSession());

      expect(error).toEqual(new Error("No active sub session"));
    });

    test("leaves the session active and the store untouched", async () => {
      const { ctx, store, sessionId } = await startAndPause();
      const before = store.getTables();

      await errorFrom(() => ctx().finishSession());

      expect(store.getTables()).toEqual(before);
      expect(store.getValue("activeSessionId")).toBe(sessionId);
      expect(ctx().isTimerPaused).toBe(true);
    });

    // completeTask is the real caller of finishSession. Completing a paused
    // task is normal use; it must end the session rather than throw part-way
    // (after closing the task in Todoist and marking it completed) and leave
    // the session and task active.
    test("completing the paused task still ends the session and clears the active task", async () => {
      const { ctx, store, sessionId } = await startAndPause();
      seedTask(store);

      await act(async () => {
        await ctx()
          .completeTask("task-1")
          .catch(() => {});
      });

      expect(store.getValue("activeSessionId")).toBe("");
      expect(store.getValue("activeTaskId")).toBe("");
      for (const id of subSessionIdsOf(store, sessionId)) {
        expect(store.getCell(SUB_SESSION_TABLE_ID, id, "end")).toEqual(
          expect.any(String),
        );
      }
    });
  });

  test("with no active session, fails explicitly and leaves the store untouched", async () => {
    const { ctx, store } = await renderTasksProvider();
    const before = store.getTables();

    const error = await errorFrom(() => ctx().finishSession());

    expect(error).toEqual(new Error("No active session"));
    expect(store.getTables()).toEqual(before);
  });
});
