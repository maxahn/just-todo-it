import {
  act,
  mockAuthenticatedPost,
  renderTasksProvider,
} from "@/test-utils/tasksProviderHarness";
import {
  SESSION_TABLE_ID,
  SUB_SESSION_TABLE_ID,
  TASK_TABLE_ID,
} from "@/store";
import type { Store } from "tinybase/store";

beforeEach(() => {
  mockAuthenticatedPost.mockReset();
  mockAuthenticatedPost.mockResolvedValue({});
});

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
  const seedTask = (store: Store) =>
    store.setRow(TASK_TABLE_ID, "task-1", {
      id: "task-1",
      content: "Write quarterly report",
      isCompleted: false,
    });

  test("closes the task in Todoist, marks it completed, ends the session and clears the active task", async () => {
    const h = await renderTasksProvider();
    seedTask(h.store);
    await act(() => h.ctx().startTask("task-1"));
    const subSessionId = h.store.getValue("activeSubSessionId") as string;

    await act(() => h.ctx().completeTask("task-1"));

    expect(mockAuthenticatedPost).toHaveBeenCalledWith("/tasks/task-1/close");
    expect(h.store.getCell(TASK_TABLE_ID, "task-1", "isCompleted")).toBe(true);
    expect(h.store.getCell(SUB_SESSION_TABLE_ID, subSessionId, "end")).toEqual(
      expect.any(String),
    );
    expect(h.store.getValue("activeSessionId")).toBe("");
    expect(h.store.getValue("activeSubSessionId")).toBe("");
    expect(h.store.getValue("activeTaskId")).toBe("");
    expect(h.ctx().isCompleting).toBe(false);
  });

  test("with no active session, marks the task completed without creating a session", async () => {
    const h = await renderTasksProvider();
    seedTask(h.store);

    await act(() => h.ctx().completeTask("task-1"));

    expect(mockAuthenticatedPost).toHaveBeenCalledWith("/tasks/task-1/close");
    expect(h.store.getCell(TASK_TABLE_ID, "task-1", "isCompleted")).toBe(true);
    expect(h.store.getRowIds(SESSION_TABLE_ID)).toEqual([]);
    expect(h.store.getValue("activeTaskId")).toBe("");
  });

  describe("when the Todoist API call fails", () => {
    const completeWithApiFailure = async () => {
      const h = await renderTasksProvider();
      seedTask(h.store);
      await act(() => h.ctx().startTask("task-1"));
      mockAuthenticatedPost.mockRejectedValueOnce(new Error("Network error"));
      await act(async () => {
        await h
          .ctx()
          .completeTask("task-1")
          .catch(() => {});
      });
      return h;
    };

    test("the task is not shown as completed", async () => {
      const { store } = await completeWithApiFailure();

      expect(store.getCell(TASK_TABLE_ID, "task-1", "isCompleted")).toBe(false);
    });

    test("the task stays the active task", async () => {
      const { store } = await completeWithApiFailure();

      expect(store.getValue("activeTaskId")).toBe("task-1");
    });

    test("isCompleting is reset", async () => {
      const { ctx } = await completeWithApiFailure();

      expect(ctx().isCompleting).toBe(false);
    });
  });
});
