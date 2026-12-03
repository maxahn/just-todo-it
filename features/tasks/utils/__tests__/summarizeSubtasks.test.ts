import { summarizeSubtasks } from "../summarizeSubtasks";
import type { Subtask } from "../../types";

const subtask = (over: Partial<Subtask> & Pick<Subtask, "id">): Subtask => ({
  parentTaskId: "task1",
  title: "Untitled",
  order: 0,
  isCompleted: true,
  ...over,
});

describe("summarizeSubtasks", () => {
  test("no subtasks returns an empty summary", () => {
    expect(
      summarizeSubtasks({
        subtasks: [],
        sessions: [],
        subSessions: [],
        distractions: [],
      }),
    ).toEqual({ subtasks: [], totalTimeMs: 0, totalDistractions: 0 });
  });

  test("rolls up time per subtask via its sessions' sub-sessions", () => {
    const summary = summarizeSubtasks({
      subtasks: [
        subtask({ id: "st1", title: "Draft", order: 0 }),
        subtask({ id: "st2", title: "Review", order: 1 }),
      ],
      sessions: [
        { id: "s1", subtaskId: "st1" },
        { id: "s2", subtaskId: "st2" },
      ],
      subSessions: [
        // st1: 60s
        {
          sessionId: "s1",
          start: "2025-01-01T00:00:00.000Z",
          end: "2025-01-01T00:01:00.000Z",
        },
        // st2: 30s + 30s = 60s across two sub-sessions
        {
          sessionId: "s2",
          start: "2025-01-01T00:02:00.000Z",
          end: "2025-01-01T00:02:30.000Z",
        },
        {
          sessionId: "s2",
          start: "2025-01-01T00:03:00.000Z",
          end: "2025-01-01T00:03:30.000Z",
        },
      ],
      distractions: [],
    });

    expect(summary.subtasks).toEqual([
      { subtaskId: "st1", name: "Draft", timeMs: 60_000, distractions: 0 },
      { subtaskId: "st2", name: "Review", timeMs: 60_000, distractions: 0 },
    ]);
    expect(summary.totalTimeMs).toBe(120_000);
    expect(summary.totalDistractions).toBe(0);
  });

  test("sums a subtask's time across multiple sessions", () => {
    const summary = summarizeSubtasks({
      subtasks: [subtask({ id: "st1", title: "Draft", order: 0 })],
      sessions: [
        { id: "s1", subtaskId: "st1" },
        { id: "s2", subtaskId: "st1" },
      ],
      subSessions: [
        {
          sessionId: "s1",
          start: "2025-01-01T00:00:00.000Z",
          end: "2025-01-01T00:01:00.000Z",
        },
        {
          sessionId: "s2",
          start: "2025-01-01T01:00:00.000Z",
          end: "2025-01-01T01:02:00.000Z",
        },
      ],
      distractions: [],
    });

    expect(summary.subtasks[0].timeMs).toBe(180_000);
    expect(summary.totalTimeMs).toBe(180_000);
  });

  test("attributes distractions to a subtask via its sessions", () => {
    const summary = summarizeSubtasks({
      subtasks: [
        subtask({ id: "st1", title: "Draft", order: 0 }),
        subtask({ id: "st2", title: "Review", order: 1 }),
      ],
      sessions: [
        { id: "s1", subtaskId: "st1" },
        { id: "s2", subtaskId: "st2" },
      ],
      subSessions: [],
      distractions: [
        { sessionId: "s1" },
        { sessionId: "s1" },
        { sessionId: "s2" },
      ],
    });

    expect(summary.subtasks[0].distractions).toBe(2);
    expect(summary.subtasks[1].distractions).toBe(1);
    expect(summary.totalDistractions).toBe(3);
  });

  test("orders rows by subtask order regardless of input order", () => {
    const summary = summarizeSubtasks({
      subtasks: [
        subtask({ id: "st2", title: "Second", order: 1 }),
        subtask({ id: "st1", title: "First", order: 0 }),
      ],
      sessions: [],
      subSessions: [],
      distractions: [],
    });

    expect(summary.subtasks.map((r) => r.name)).toEqual(["First", "Second"]);
  });

  test("includes a subtask with no sessions as a zero row", () => {
    const summary = summarizeSubtasks({
      subtasks: [
        subtask({ id: "st1", title: "Draft", order: 0 }),
        subtask({ id: "st2", title: "Untouched", order: 1 }),
      ],
      sessions: [{ id: "s1", subtaskId: "st1" }],
      subSessions: [
        {
          sessionId: "s1",
          start: "2025-01-01T00:00:00.000Z",
          end: "2025-01-01T00:01:00.000Z",
        },
      ],
      distractions: [],
    });

    expect(summary.subtasks[1]).toEqual({
      subtaskId: "st2",
      name: "Untouched",
      timeMs: 0,
      distractions: 0,
    });
  });

  test("ignores sessions and distractions not attributed to any subtask", () => {
    const summary = summarizeSubtasks({
      subtasks: [subtask({ id: "st1", title: "Draft", order: 0 })],
      // A pre-breakdown session (no subtaskId) and an unrelated subtask's session.
      sessions: [
        { id: "s0" },
        { id: "s1", subtaskId: "st1" },
        { id: "s9", subtaskId: "other" },
      ],
      subSessions: [
        {
          sessionId: "s0",
          start: "2025-01-01T00:00:00.000Z",
          end: "2025-01-01T00:05:00.000Z",
        },
        {
          sessionId: "s1",
          start: "2025-01-01T00:10:00.000Z",
          end: "2025-01-01T00:11:00.000Z",
        },
      ],
      distractions: [{ sessionId: "s0" }, { sessionId: "s9" }],
    });

    expect(summary.subtasks[0].timeMs).toBe(60_000);
    expect(summary.subtasks[0].distractions).toBe(0);
    expect(summary.totalTimeMs).toBe(60_000);
    expect(summary.totalDistractions).toBe(0);
  });

  test("an in-progress sub-session (no end) counts up to now", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2025-01-01T00:00:45.000Z"));

    const summary = summarizeSubtasks({
      subtasks: [subtask({ id: "st1", title: "Draft", order: 0 })],
      sessions: [{ id: "s1", subtaskId: "st1" }],
      subSessions: [{ sessionId: "s1", start: "2025-01-01T00:00:00.000Z" }],
      distractions: [],
    });

    expect(summary.subtasks[0].timeMs).toBe(45_000);

    jest.useRealTimers();
  });
});
