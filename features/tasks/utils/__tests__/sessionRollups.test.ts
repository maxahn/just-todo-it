import {
  subSessionMs,
  durationWithin,
  subSessionsForTask,
  taskMs,
  completionTimesMs,
  type RollupSession,
  type RollupSubSession,
} from "../sessionRollups";

// A fixed instant so running sub-sessions are deterministic without fake timers.
const NOW = new Date("2025-01-01T00:10:00.000Z").getTime();
const at = (iso: string) => new Date(iso).getTime();

describe("subSessionMs", () => {
  test("an ended sub-session is end − start", () => {
    expect(
      subSessionMs(
        { start: "2025-01-01T00:00:00.000Z", end: "2025-01-01T00:01:00.000Z" },
        NOW,
      ),
    ).toBe(60_000);
  });

  test("a running sub-session counts up to the injected now", () => {
    expect(subSessionMs({ start: "2025-01-01T00:09:30.000Z" }, NOW)).toBe(30_000);
  });

  test("a span whose end precedes its start contributes 0, never negative", () => {
    expect(
      subSessionMs(
        { start: "2025-01-01T00:05:00.000Z", end: "2025-01-01T00:04:59.000Z" },
        NOW,
      ),
    ).toBe(0);
  });

  test("defaults now to Date.now() when omitted", () => {
    const spy = jest
      .spyOn(Date, "now")
      .mockReturnValue(at("2025-01-01T00:00:45.000Z"));
    expect(subSessionMs({ start: "2025-01-01T00:00:00.000Z" })).toBe(45_000);
    spy.mockRestore();
  });
});

describe("durationWithin", () => {
  test("empty returns 0", () => {
    expect(durationWithin([], undefined, NOW)).toBe(0);
  });

  test("sums sub-millisecond spans before any flooring", () => {
    // 3 × 400ms = 1200ms. The core keeps ms; the edge floors to 1s.
    const subs: RollupSubSession[] = [
      { start: "2025-01-01T00:00:00.000Z", end: "2025-01-01T00:00:00.400Z" },
      { start: "2025-01-01T00:01:00.000Z", end: "2025-01-01T00:01:00.400Z" },
      { start: "2025-01-01T00:02:00.000Z", end: "2025-01-01T00:02:00.400Z" },
    ];
    expect(durationWithin(subs, undefined, NOW)).toBe(1200);
  });

  test("finished sub-sessions plus a running one, excluding paused time", () => {
    // 60s + 120s + 30s(running→now) = 210s
    const subs: RollupSubSession[] = [
      { start: "2025-01-01T00:00:00.000Z", end: "2025-01-01T00:01:00.000Z" },
      { start: "2025-01-01T00:05:00.000Z", end: "2025-01-01T00:07:00.000Z" },
      { start: "2025-01-01T00:09:30.000Z" },
    ];
    expect(durationWithin(subs, undefined, NOW)).toBe(210_000);
  });

  describe("with a window (the today-clip)", () => {
    const window = {
      start: at("2025-01-01T00:00:00.000Z"),
      end: at("2025-01-02T00:00:00.000Z"),
    };

    test("a span fully inside is unclipped", () => {
      expect(
        durationWithin(
          [{ start: "2025-01-01T06:00:00.000Z", end: "2025-01-01T06:05:00.000Z" }],
          window,
          NOW,
        ),
      ).toBe(300_000);
    });

    test("a span starting before the window is clipped to the window start", () => {
      // starts yesterday 23:50, ends today 00:10 → only the 10 min inside count
      expect(
        durationWithin(
          [{ start: "2024-12-31T23:50:00.000Z", end: "2025-01-01T00:10:00.000Z" }],
          window,
          NOW,
        ),
      ).toBe(600_000);
    });

    test("a span entirely outside the window contributes 0", () => {
      expect(
        durationWithin(
          [{ start: "2024-12-30T00:00:00.000Z", end: "2024-12-30T01:00:00.000Z" }],
          window,
          NOW,
        ),
      ).toBe(0);
    });

    test("a running span is clipped against now, then the window", () => {
      // running since 00:05, now is 00:10 → 5 min, inside the window
      expect(
        durationWithin([{ start: "2025-01-01T00:05:00.000Z" }], window, NOW),
      ).toBe(300_000);
    });
  });
});

describe("subSessionsForTask (the join)", () => {
  const sessions: RollupSession[] = [
    { id: "s1", taskId: "t1" },
    { id: "s2", taskId: "t1" },
    { id: "s3", taskId: "t2" },
  ];
  const subSessions: RollupSubSession[] = [
    { sessionId: "s1", start: "2025-01-01T00:00:00.000Z" },
    { sessionId: "s2", start: "2025-01-01T00:01:00.000Z" },
    { sessionId: "s3", start: "2025-01-01T00:02:00.000Z" },
    { sessionId: "orphan", start: "2025-01-01T00:03:00.000Z" },
    { start: "2025-01-01T00:04:00.000Z" }, // no sessionId
  ];

  test("returns only the sub-sessions of the task's sessions", () => {
    const result = subSessionsForTask("t1", sessions, subSessions);
    expect(result.map((ss) => ss.sessionId)).toEqual(["s1", "s2"]);
  });

  test("ignores sub-sessions whose session belongs to another task or is unknown", () => {
    expect(subSessionsForTask("t2", sessions, subSessions).map((ss) => ss.sessionId)).toEqual([
      "s3",
    ]);
  });
});

describe("taskMs", () => {
  test("sums Recorded Time across all of a task's sessions", () => {
    const sessions: RollupSession[] = [
      { id: "s1", taskId: "t1" },
      { id: "s2", taskId: "t1" },
      { id: "s3", taskId: "t2" },
    ];
    const subSessions: RollupSubSession[] = [
      { sessionId: "s1", start: "2025-01-01T00:00:00.000Z", end: "2025-01-01T00:01:00.000Z" },
      { sessionId: "s2", start: "2025-01-01T00:05:00.000Z", end: "2025-01-01T00:07:00.000Z" },
      { sessionId: "s3", start: "2025-01-01T00:00:00.000Z", end: "2025-01-01T01:00:00.000Z" },
    ];
    expect(taskMs("t1", sessions, subSessions, NOW)).toBe(180_000);
  });
});

describe("completionTimesMs", () => {
  const sessions: RollupSession[] = [
    { id: "s1", taskId: "t1", completedAt: "2025-01-03T00:00:00.000Z" },
    { id: "s2", taskId: "t1", completedAt: "2025-01-01T00:00:00.000Z" },
    { id: "s3", taskId: "t1", completedAt: "2025-01-02T00:00:00.000Z" },
    { id: "s4", taskId: "t1" }, // not completed
    { id: "s5", taskId: "t2", completedAt: "2025-01-04T00:00:00.000Z" }, // other task
  ];
  const subSessions: RollupSubSession[] = [
    { sessionId: "s1", start: "2025-01-03T00:00:00.000Z", end: "2025-01-03T00:01:00.000Z" }, // 60s
    { sessionId: "s2", start: "2025-01-01T00:00:00.000Z", end: "2025-01-01T00:02:00.000Z" }, // 120s
    { sessionId: "s3", start: "2025-01-02T00:00:00.000Z", end: "2025-01-02T00:03:00.000Z" }, // 180s
    { sessionId: "s4", start: "2025-01-05T00:00:00.000Z", end: "2025-01-05T00:09:00.000Z" }, // ignored
    { sessionId: "s5", start: "2025-01-04T00:00:00.000Z", end: "2025-01-04T00:10:00.000Z" }, // ignored
  ];

  test("newest first, completed sessions only, this task only", () => {
    expect(completionTimesMs("t1", sessions, subSessions)).toEqual([
      60_000, // s1, completed 01-03
      180_000, // s3, completed 01-02
      120_000, // s2, completed 01-01
    ]);
  });

  test("limit keeps the most recent N", () => {
    expect(completionTimesMs("t1", sessions, subSessions, { limit: 2 })).toEqual([
      60_000,
      180_000,
    ]);
  });

  test("a task with no completed sessions yields an empty list", () => {
    expect(completionTimesMs("nope", sessions, subSessions)).toEqual([]);
  });

  test("an empty completedAt is not a completion", () => {
    const withBlank: RollupSession[] = [{ id: "s9", taskId: "t9", completedAt: "" }];
    const subs: RollupSubSession[] = [
      { sessionId: "s9", start: "2025-01-01T00:00:00.000Z", end: "2025-01-01T01:00:00.000Z" },
    ];
    expect(completionTimesMs("t9", withBlank, subs)).toEqual([]);
  });

  test("a running sub-session on a completed session contributes 0, not time-to-now", () => {
    const completed: RollupSession[] = [
      { id: "s1", taskId: "t1", completedAt: "2025-01-01T00:10:00.000Z" },
    ];
    const subs: RollupSubSession[] = [
      { sessionId: "s1", start: "2025-01-01T00:00:00.000Z" }, // no end
    ];
    expect(completionTimesMs("t1", completed, subs)).toEqual([0]);
  });
});
