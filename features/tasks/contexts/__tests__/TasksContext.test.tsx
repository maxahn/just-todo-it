import {
  act,
  mockAuthenticatedPost,
  renderTasksProvider,
  resetTodoistApiMocks,
  seedTask,
} from "@/test-utils/tasksProviderHarness";
import {
  SESSION_TABLE_ID,
  SUB_SESSION_TABLE_ID,
  TASK_EXTRA_TABLE_ID,
  TASK_TABLE_ID,
} from "@/store";

beforeEach(resetTodoistApiMocks);

describe("startTask", () => {
  test("creates a session for the task with a running sub-session and makes them active", async () => {
    const { ctx, store } = await renderTasksProvider();

    await act(() => ctx().startTask("task-1"));

    const sessionId = store.getValue("activeSessionId") as string;
    const subSessionId = store.getValue("activeSubSessionId") as string;
    expect(store.getValue("activeTaskId")).toBe("task-1");
    expect(store.getRow(SESSION_TABLE_ID, sessionId)).toMatchObject({
      taskId: "task-1",
    });
    const subSession = store.getRow(SUB_SESSION_TABLE_ID, subSessionId);
    expect(subSession.sessionId).toBe(sessionId);
    expect(typeof subSession.start).toBe("string");
    expect(subSession.end).toBeUndefined();
  });

  test("starting another task makes the new session active", async () => {
    const { ctx, store } = await renderTasksProvider();
    await act(() => ctx().startTask("task-1"));
    const firstSessionId = store.getValue("activeSessionId");

    await act(() => ctx().startTask("task-2"));

    const secondSessionId = store.getValue("activeSessionId") as string;
    expect(secondSessionId).not.toBe(firstSessionId);
    expect(store.getValue("activeTaskId")).toBe("task-2");
    expect(store.getCell(SESSION_TABLE_ID, secondSessionId, "taskId")).toBe(
      "task-2",
    );
  });

  // Session (GLOSSARY): one continuous attempt, ending on complete or cancel.
  // Starting a different task must not leave the previous session's
  // sub-session running forever.
  test("starting another task ends the previously active session instead of orphaning it", async () => {
    const { ctx, store } = await renderTasksProvider();
    await act(() => ctx().startTask("task-1"));
    const firstSubSessionId = store.getValue("activeSubSessionId") as string;

    await act(() => ctx().startTask("task-2"));

    expect(
      store.getCell(SUB_SESSION_TABLE_ID, firstSubSessionId, "end"),
    ).toEqual(expect.any(String));
  });
});

describe("completeTask", () => {
  test("closes the task in Todoist, marks it completed, ends the session and clears the active task", async () => {
    const { ctx, store } = await renderTasksProvider();
    seedTask(store);
    await act(() => ctx().startTask("task-1"));
    const subSessionId = store.getValue("activeSubSessionId") as string;

    await act(() => ctx().completeTask("task-1"));

    expect(mockAuthenticatedPost).toHaveBeenCalledWith("/tasks/task-1/close");
    expect(store.getCell(TASK_TABLE_ID, "task-1", "isCompleted")).toBe(true);
    expect(store.getCell(SUB_SESSION_TABLE_ID, subSessionId, "end")).toEqual(
      expect.any(String),
    );
    expect(store.getValue("activeSessionId")).toBe("");
    expect(store.getValue("activeSubSessionId")).toBe("");
    expect(store.getValue("activeTaskId")).toBe("");
    expect(ctx().isCompleting).toBe(false);
  });

  test("records completedAt ISO timestamp on the session row", async () => {
    const { ctx, store } = await renderTasksProvider();
    seedTask(store);
    await act(() => ctx().startTask("task-1"));
    const sessionId = store.getValue("activeSessionId") as string;

    await act(() => ctx().completeTask("task-1"));

    const completedAt = store.getCell(
      SESSION_TABLE_ID,
      sessionId,
      "completedAt",
    );
    expect(typeof completedAt).toBe("string");
    expect(() => new Date(completedAt as string).toISOString()).not.toThrow();
  });

  test("records estimatedDuration from tasks_extra on the session row", async () => {
    const { ctx, store } = await renderTasksProvider();
    seedTask(store);
    store.setRow(TASK_EXTRA_TABLE_ID, "task-1", { estimatedDuration: 45 });
    await act(() => ctx().startTask("task-1"));
    const sessionId = store.getValue("activeSessionId") as string;

    await act(() => ctx().completeTask("task-1"));

    expect(
      store.getCell(SESSION_TABLE_ID, sessionId, "estimatedDuration"),
    ).toBe(45);
  });

  test("defaults estimatedDuration to 25 when tasks_extra has none", async () => {
    const { ctx, store } = await renderTasksProvider();
    seedTask(store);
    await act(() => ctx().startTask("task-1"));
    const sessionId = store.getValue("activeSessionId") as string;

    await act(() => ctx().completeTask("task-1"));

    expect(
      store.getCell(SESSION_TABLE_ID, sessionId, "estimatedDuration"),
    ).toBe(25);
  });

  test("with no active session, marks the task completed without creating a session", async () => {
    const { ctx, store } = await renderTasksProvider();
    seedTask(store);

    await act(() => ctx().completeTask("task-1"));

    expect(mockAuthenticatedPost).toHaveBeenCalledWith("/tasks/task-1/close");
    expect(store.getCell(TASK_TABLE_ID, "task-1", "isCompleted")).toBe(true);
    expect(store.getRowIds(SESSION_TABLE_ID)).toEqual([]);
    expect(store.getValue("activeTaskId")).toBe("");
  });

  describe("completion recording edge cases", () => {
    test("completedAt persists on session even after activeSessionId is cleared", async () => {
      const { ctx, store } = await renderTasksProvider();
      seedTask(store);
      await act(() => ctx().startTask("task-1"));
      const sessionId = store.getValue("activeSessionId") as string;

      await act(() => ctx().completeTask("task-1"));

      // Session has completedAt AND activeSessionId is cleared — both must hold
      expect(store.getCell(SESSION_TABLE_ID, sessionId, "completedAt")).toEqual(
        expect.any(String),
      );
      expect(store.getValue("activeSessionId")).toBe("");
    });

    test("estimatedDuration of 0 is preserved on session (not replaced with 25)", async () => {
      const { ctx, store } = await renderTasksProvider();
      seedTask(store);
      store.setRow(TASK_EXTRA_TABLE_ID, "task-1", { estimatedDuration: 0 });
      await act(() => ctx().startTask("task-1"));
      const sessionId = store.getValue("activeSessionId") as string;

      await act(() => ctx().completeTask("task-1"));

      expect(
        store.getCell(SESSION_TABLE_ID, sessionId, "estimatedDuration"),
      ).toBe(0);
    });

    test("completing same task twice: first session keeps its completedAt, second complete has no session", async () => {
      const { ctx, store } = await renderTasksProvider();
      seedTask(store);
      await act(() => ctx().startTask("task-1"));
      const firstSessionId = store.getValue("activeSessionId") as string;

      await act(() => ctx().completeTask("task-1"));

      const firstCompletedAt = store.getCell(
        SESSION_TABLE_ID,
        firstSessionId,
        "completedAt",
      ) as string;

      // Re-seed the task as not completed so we can complete it again
      store.setPartialRow(TASK_TABLE_ID, "task-1", { isCompleted: false });
      await act(() => ctx().completeTask("task-1"));

      // First session's completedAt is unchanged
      expect(
        store.getCell(SESSION_TABLE_ID, firstSessionId, "completedAt"),
      ).toBe(firstCompletedAt);
      // No new session was created (no active session for the second complete)
      expect(store.getValue("activeSessionId")).toBe("");
    });
  });

  // Spec user story 2: when Todoist rejects the close, local state rolls back,
  // so the task, its session and its running sub-session look as they did
  // before the attempt.
  describe("when the Todoist API call fails", () => {
    const completeWithApiFailure = async () => {
      const { ctx, store } = await renderTasksProvider();
      seedTask(store);
      await act(() => ctx().startTask("task-1"));
      const sessionId = store.getValue("activeSessionId") as string;
      const subSessionId = store.getValue("activeSubSessionId") as string;
      mockAuthenticatedPost.mockRejectedValueOnce(new Error("Network error"));
      await act(async () => {
        await ctx()
          .completeTask("task-1")
          .catch(() => {});
      });
      return { ctx, store, sessionId, subSessionId };
    };

    test("the task is not shown as completed", async () => {
      const { store } = await completeWithApiFailure();

      expect(store.getCell(TASK_TABLE_ID, "task-1", "isCompleted")).toBe(false);
    });

    test("the task stays the active task", async () => {
      const { store } = await completeWithApiFailure();

      expect(store.getValue("activeTaskId")).toBe("task-1");
    });

    test("the session and its sub-session stay active", async () => {
      const { store, sessionId, subSessionId } = await completeWithApiFailure();

      expect(store.getValue("activeSessionId")).toBe(sessionId);
      expect(store.getValue("activeSubSessionId")).toBe(subSessionId);
    });

    test("the active sub-session is left running, with no end written", async () => {
      const { store, subSessionId } = await completeWithApiFailure();

      expect(store.hasRow(SUB_SESSION_TABLE_ID, subSessionId)).toBe(true);
      expect(
        store.getCell(SUB_SESSION_TABLE_ID, subSessionId, "end"),
      ).toBeUndefined();
    });

    test("isCompleting is reset", async () => {
      const { ctx } = await completeWithApiFailure();

      expect(ctx().isCompleting).toBe(false);
    });
  });
});
