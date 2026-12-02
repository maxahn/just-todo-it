import { createMergeableStore } from "tinybase/mergeable-store";
import { backfillSessionCompletionData } from "../backfillSessionCompletionData";
import {
  SESSION_TABLE_ID,
  SUB_SESSION_TABLE_ID,
  TASK_EXTRA_TABLE_ID,
} from "@/store";

function makeStore() {
  return createMergeableStore("test");
}

describe("backfillSessionCompletionData", () => {
  test("skips sessions that already have completedAt", () => {
    const store = makeStore();
    store.setRow(SESSION_TABLE_ID, "s1", {
      id: "s1",
      taskId: "t1",
      completedAt: "2025-01-01T00:10:00.000Z",
      estimatedDuration: 30,
    });
    store.setRow(SUB_SESSION_TABLE_ID, "ss1", {
      id: "ss1",
      sessionId: "s1",
      start: "2025-01-01T00:00:00.000Z",
      end: "2025-01-01T00:10:00.000Z",
    });

    backfillSessionCompletionData(store, "");

    expect(store.getCell(SESSION_TABLE_ID, "s1", "completedAt")).toBe(
      "2025-01-01T00:10:00.000Z",
    );
    expect(store.getCell(SESSION_TABLE_ID, "s1", "estimatedDuration")).toBe(30);
  });

  test("skips cancelled sessions", () => {
    const store = makeStore();
    store.setRow(SESSION_TABLE_ID, "s1", {
      id: "s1",
      taskId: "t1",
      cancelledAt: "2025-01-01T00:10:00.000Z",
    });
    store.setRow(SUB_SESSION_TABLE_ID, "ss1", {
      id: "ss1",
      sessionId: "s1",
      start: "2025-01-01T00:00:00.000Z",
      end: "2025-01-01T00:08:00.000Z",
    });

    backfillSessionCompletionData(store, "");

    expect(store.getCell(SESSION_TABLE_ID, "s1", "completedAt")).toBeUndefined();
  });

  test("skips the active session", () => {
    const store = makeStore();
    store.setRow(SESSION_TABLE_ID, "s1", { id: "s1", taskId: "t1" });
    store.setRow(SUB_SESSION_TABLE_ID, "ss1", {
      id: "ss1",
      sessionId: "s1",
      start: "2025-01-01T00:00:00.000Z",
      end: "2025-01-01T00:10:00.000Z",
    });

    backfillSessionCompletionData(store, "s1");

    expect(store.getCell(SESSION_TABLE_ID, "s1", "completedAt")).toBeUndefined();
  });

  test("skips sessions with no sub-sessions", () => {
    const store = makeStore();
    store.setRow(SESSION_TABLE_ID, "s1", { id: "s1", taskId: "t1" });

    backfillSessionCompletionData(store, "");

    expect(store.getCell(SESSION_TABLE_ID, "s1", "completedAt")).toBeUndefined();
  });

  test("sets completedAt to the latest sub-session end timestamp", () => {
    const store = makeStore();
    store.setRow(SESSION_TABLE_ID, "s1", { id: "s1", taskId: "t1" });
    store.setRow(SUB_SESSION_TABLE_ID, "ss1", {
      id: "ss1",
      sessionId: "s1",
      start: "2025-01-01T00:00:00.000Z",
      end: "2025-01-01T00:05:00.000Z",
    });
    store.setRow(SUB_SESSION_TABLE_ID, "ss2", {
      id: "ss2",
      sessionId: "s1",
      start: "2025-01-01T00:06:00.000Z",
      end: "2025-01-01T00:10:00.000Z",
    });
    store.setRow(SUB_SESSION_TABLE_ID, "ss3", {
      id: "ss3",
      sessionId: "s1",
      start: "2025-01-01T00:03:00.000Z",
      end: "2025-01-01T00:04:00.000Z",
    });

    backfillSessionCompletionData(store, "");

    expect(store.getCell(SESSION_TABLE_ID, "s1", "completedAt")).toBe(
      "2025-01-01T00:10:00.000Z",
    );
  });

  test("uses estimatedDuration from tasks_extra when available", () => {
    const store = makeStore();
    store.setRow(SESSION_TABLE_ID, "s1", { id: "s1", taskId: "t1" });
    store.setRow(SUB_SESSION_TABLE_ID, "ss1", {
      id: "ss1",
      sessionId: "s1",
      start: "2025-01-01T00:00:00.000Z",
      end: "2025-01-01T00:10:00.000Z",
    });
    store.setRow(TASK_EXTRA_TABLE_ID, "t1", { estimatedDuration: 45 });

    backfillSessionCompletionData(store, "");

    expect(store.getCell(SESSION_TABLE_ID, "s1", "estimatedDuration")).toBe(45);
  });

  test("completes the session but records no estimatedDuration when no tasks_extra row exists", () => {
    const store = makeStore();
    store.setRow(SESSION_TABLE_ID, "s1", { id: "s1", taskId: "t1" });
    store.setRow(SUB_SESSION_TABLE_ID, "ss1", {
      id: "ss1",
      sessionId: "s1",
      start: "2025-01-01T00:00:00.000Z",
      end: "2025-01-01T00:10:00.000Z",
    });

    backfillSessionCompletionData(store, "");

    expect(store.getCell(SESSION_TABLE_ID, "s1", "completedAt")).toBe(
      "2025-01-01T00:10:00.000Z",
    );
    expect(
      store.hasCell(SESSION_TABLE_ID, "s1", "estimatedDuration"),
    ).toBe(false);
  });

  test("is idempotent — running twice produces the same result", () => {
    const store = makeStore();
    store.setRow(SESSION_TABLE_ID, "s1", { id: "s1", taskId: "t1" });
    store.setRow(SUB_SESSION_TABLE_ID, "ss1", {
      id: "ss1",
      sessionId: "s1",
      start: "2025-01-01T00:00:00.000Z",
      end: "2025-01-01T00:10:00.000Z",
    });
    store.setRow(TASK_EXTRA_TABLE_ID, "t1", { estimatedDuration: 45 });

    backfillSessionCompletionData(store, "");
    backfillSessionCompletionData(store, "");

    expect(store.getCell(SESSION_TABLE_ID, "s1", "completedAt")).toBe(
      "2025-01-01T00:10:00.000Z",
    );
    expect(store.getCell(SESSION_TABLE_ID, "s1", "estimatedDuration")).toBe(45);
  });

  test("backfills multiple sessions independently", () => {
    const store = makeStore();
    store.setRow(SESSION_TABLE_ID, "s1", { id: "s1", taskId: "t1" });
    store.setRow(SESSION_TABLE_ID, "s2", { id: "s2", taskId: "t2" });
    store.setRow(SUB_SESSION_TABLE_ID, "ss1", {
      id: "ss1",
      sessionId: "s1",
      start: "2025-01-01T00:00:00.000Z",
      end: "2025-01-01T00:05:00.000Z",
    });
    store.setRow(SUB_SESSION_TABLE_ID, "ss2", {
      id: "ss2",
      sessionId: "s2",
      start: "2025-01-01T00:00:00.000Z",
      end: "2025-01-01T00:20:00.000Z",
    });

    backfillSessionCompletionData(store, "");

    expect(store.getCell(SESSION_TABLE_ID, "s1", "completedAt")).toBe(
      "2025-01-01T00:05:00.000Z",
    );
    expect(store.getCell(SESSION_TABLE_ID, "s2", "completedAt")).toBe(
      "2025-01-01T00:20:00.000Z",
    );
  });

  test("skips sub-sessions without an end timestamp", () => {
    const store = makeStore();
    store.setRow(SESSION_TABLE_ID, "s1", { id: "s1", taskId: "t1" });
    // One sub-session with end, one without (in-progress)
    store.setRow(SUB_SESSION_TABLE_ID, "ss1", {
      id: "ss1",
      sessionId: "s1",
      start: "2025-01-01T00:00:00.000Z",
      end: "2025-01-01T00:05:00.000Z",
    });
    store.setRow(SUB_SESSION_TABLE_ID, "ss2", {
      id: "ss2",
      sessionId: "s1",
      start: "2025-01-01T00:06:00.000Z",
    });

    backfillSessionCompletionData(store, "");

    // Should use the end from ss1, ignoring ss2 which has no end
    expect(store.getCell(SESSION_TABLE_ID, "s1", "completedAt")).toBe(
      "2025-01-01T00:05:00.000Z",
    );
  });

  describe("edge cases", () => {
    test("sub-session with empty string end is treated as missing", () => {
      const store = makeStore();
      store.setRow(SESSION_TABLE_ID, "s1", { id: "s1", taskId: "t1" });
      store.setRow(SUB_SESSION_TABLE_ID, "ss1", {
        id: "ss1",
        sessionId: "s1",
        start: "2025-01-01T00:00:00.000Z",
        end: "",
      });

      backfillSessionCompletionData(store, "");

      expect(
        store.getCell(SESSION_TABLE_ID, "s1", "completedAt"),
      ).toBeUndefined();
    });

    test("session where all sub-sessions lack end is not backfilled", () => {
      const store = makeStore();
      store.setRow(SESSION_TABLE_ID, "s1", { id: "s1", taskId: "t1" });
      store.setRow(SUB_SESSION_TABLE_ID, "ss1", {
        id: "ss1",
        sessionId: "s1",
        start: "2025-01-01T00:00:00.000Z",
      });
      store.setRow(SUB_SESSION_TABLE_ID, "ss2", {
        id: "ss2",
        sessionId: "s1",
        start: "2025-01-01T00:05:00.000Z",
      });

      backfillSessionCompletionData(store, "");

      expect(
        store.getCell(SESSION_TABLE_ID, "s1", "completedAt"),
      ).toBeUndefined();
    });

    test("preserves tasks_extra.estimatedDuration of 0 (does not replace with 25)", () => {
      const store = makeStore();
      store.setRow(SESSION_TABLE_ID, "s1", { id: "s1", taskId: "t1" });
      store.setRow(SUB_SESSION_TABLE_ID, "ss1", {
        id: "ss1",
        sessionId: "s1",
        start: "2025-01-01T00:00:00.000Z",
        end: "2025-01-01T00:10:00.000Z",
      });
      store.setRow(TASK_EXTRA_TABLE_ID, "t1", { estimatedDuration: 0 });

      backfillSessionCompletionData(store, "");

      expect(store.getCell(SESSION_TABLE_ID, "s1", "estimatedDuration")).toBe(0);
    });

    test("session with taskId pointing to deleted task completes but records no estimatedDuration", () => {
      const store = makeStore();
      store.setRow(SESSION_TABLE_ID, "s1", {
        id: "s1",
        taskId: "deleted-task",
      });
      store.setRow(SUB_SESSION_TABLE_ID, "ss1", {
        id: "ss1",
        sessionId: "s1",
        start: "2025-01-01T00:00:00.000Z",
        end: "2025-01-01T00:10:00.000Z",
      });

      backfillSessionCompletionData(store, "");

      expect(store.getCell(SESSION_TABLE_ID, "s1", "completedAt")).toBe(
        "2025-01-01T00:10:00.000Z",
      );
      expect(
        store.hasCell(SESSION_TABLE_ID, "s1", "estimatedDuration"),
      ).toBe(false);
    });
  });
});
