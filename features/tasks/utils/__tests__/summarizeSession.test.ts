import { summarizeSession } from "../summarizeSession";
import type { Subtask } from "../../types";

const subtask = (over: Partial<Subtask> & Pick<Subtask, "id">): Subtask => ({
  parentTaskId: "task1",
  title: "Untitled",
  order: 0,
  isCompleted: true,
  ...over,
});

describe("summarizeSession", () => {
  test("session with no distractions and no estimate returns zeroes and null metEstimate", () => {
    const summary = summarizeSession({
      subSessions: [
        {
          start: "2025-01-01T00:00:00.000Z",
          end: "2025-01-01T00:05:00.000Z",
        },
      ],
      distractions: [],
    });

    expect(summary.totalTimeMs).toBe(300_000);
    expect(summary.estimatedDurationMs).toBeUndefined();
    expect(summary.metEstimate).toBeNull();
    expect(summary.totalDistractions).toBe(0);
    expect(summary.timeline.events).toEqual([]);
    expect(summary.timeline.pauses).toEqual([]);
    expect(summary.timeline.sessionStartMs).toBe(
      new Date("2025-01-01T00:00:00.000Z").getTime(),
    );
    expect(summary.timeline.sessionEndMs).toBe(
      new Date("2025-01-01T00:05:00.000Z").getTime(),
    );
  });

  test("session with distractions returns correct count and timeline offsets", () => {
    const summary = summarizeSession({
      subSessions: [
        {
          start: "2025-01-01T00:00:00.000Z",
          end: "2025-01-01T00:10:00.000Z",
        },
      ],
      distractions: [
        { timestamp: "2025-01-01T00:02:00.000Z" },
        { timestamp: "2025-01-01T00:07:30.000Z" },
      ],
    });

    expect(summary.totalDistractions).toBe(2);
    expect(summary.timeline.events).toEqual([
      { offsetMs: 120_000 },
      { offsetMs: 450_000 },
    ]);
  });

  test("session under estimate returns metEstimate true", () => {
    const summary = summarizeSession({
      subSessions: [
        {
          start: "2025-01-01T00:00:00.000Z",
          end: "2025-01-01T00:04:00.000Z",
        },
      ],
      distractions: [],
      estimatedDuration: 5, // 5 minutes
    });

    expect(summary.totalTimeMs).toBe(240_000);
    expect(summary.estimatedDurationMs).toBe(300_000);
    expect(summary.metEstimate).toBe(true);
  });

  test("session over estimate returns metEstimate false", () => {
    const summary = summarizeSession({
      subSessions: [
        {
          start: "2025-01-01T00:00:00.000Z",
          end: "2025-01-01T00:06:00.000Z",
        },
      ],
      distractions: [],
      estimatedDuration: 5,
    });

    expect(summary.totalTimeMs).toBe(360_000);
    expect(summary.estimatedDurationMs).toBe(300_000);
    expect(summary.metEstimate).toBe(false);
  });

  test("pauses between sub-sessions appear as timeline pause regions", () => {
    const summary = summarizeSession({
      subSessions: [
        {
          start: "2025-01-01T00:00:00.000Z",
          end: "2025-01-01T00:05:00.000Z",
        },
        {
          start: "2025-01-01T00:10:00.000Z",
          end: "2025-01-01T00:15:00.000Z",
        },
      ],
      distractions: [],
    });

    expect(summary.totalTimeMs).toBe(600_000); // 10 min working, 5 min pause excluded
    expect(summary.timeline.sessionStartMs).toBe(
      new Date("2025-01-01T00:00:00.000Z").getTime(),
    );
    expect(summary.timeline.sessionEndMs).toBe(
      new Date("2025-01-01T00:15:00.000Z").getTime(),
    );
    expect(summary.timeline.pauses).toEqual([
      { startOffsetMs: 300_000, endOffsetMs: 600_000 },
    ]);
  });

  test("distraction during a pause still appears on the timeline", () => {
    const summary = summarizeSession({
      subSessions: [
        {
          start: "2025-01-01T00:00:00.000Z",
          end: "2025-01-01T00:05:00.000Z",
        },
        {
          start: "2025-01-01T00:10:00.000Z",
          end: "2025-01-01T00:15:00.000Z",
        },
      ],
      distractions: [
        { timestamp: "2025-01-01T00:07:00.000Z" }, // during the pause
      ],
    });

    expect(summary.totalDistractions).toBe(1);
    expect(summary.timeline.events).toEqual([{ offsetMs: 420_000 }]);
  });

  test("session with subtasks includes per-subtask breakdown", () => {
    const summary = summarizeSession({
      subSessions: [
        {
          sessionId: "s1",
          start: "2025-01-01T00:00:00.000Z",
          end: "2025-01-01T00:03:00.000Z",
        },
        {
          sessionId: "s2",
          start: "2025-01-01T00:05:00.000Z",
          end: "2025-01-01T00:08:00.000Z",
        },
      ],
      distractions: [
        { timestamp: "2025-01-01T00:01:00.000Z", sessionId: "s1" },
      ],
      subtasks: [
        subtask({ id: "st1", title: "Draft", order: 0 }),
        subtask({ id: "st2", title: "Review", order: 1 }),
      ],
      sessions: [
        { id: "s1", subtaskId: "st1" },
        { id: "s2", subtaskId: "st2" },
      ],
    });

    expect(summary.breakdown).toBeDefined();
    expect(summary.breakdown!.subtasks).toEqual([
      { subtaskId: "st1", name: "Draft", timeMs: 180_000, distractions: 1 },
      { subtaskId: "st2", name: "Review", timeMs: 180_000, distractions: 0 },
    ]);
    expect(summary.breakdown!.totalTimeMs).toBe(360_000);
    expect(summary.breakdown!.totalDistractions).toBe(1);
  });

  test("session without subtasks has no breakdown", () => {
    const summary = summarizeSession({
      subSessions: [
        {
          start: "2025-01-01T00:00:00.000Z",
          end: "2025-01-01T00:05:00.000Z",
        },
      ],
      distractions: [],
    });

    expect(summary.breakdown).toBeUndefined();
  });

  test("in-progress sub-session counts up to now", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2025-01-01T00:03:00.000Z"));

    const summary = summarizeSession({
      subSessions: [{ start: "2025-01-01T00:00:00.000Z" }],
      distractions: [],
    });

    expect(summary.totalTimeMs).toBe(180_000);
    expect(summary.timeline.sessionEndMs).toBe(
      new Date("2025-01-01T00:03:00.000Z").getTime(),
    );

    jest.useRealTimers();
  });
});
