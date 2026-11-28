import {
  sumSessionsDurationTable,
  sumSessionsDuration,
} from "../sumSessionsDurationMs";
import type { Row } from "tinybase/store";

const makeSession = (startIso: string, endIso: string | undefined) => ({
  sessionId: "s1",
  distractionCount: 0,
  start: startIso,
  end: endIso,
});

// TinyBase rows cannot hold `undefined` cells, so an in-progress
// sub-session row simply omits `end`.
const makeRow = (startIso: string, endIso?: string): Row => ({
  sessionId: "s1",
  distractionCount: 0,
  start: startIso,
  ...(endIso ? { end: endIso } : {}),
});

describe("sumSessionsDurationTable", () => {
  test("empty table returns 0", () => {
    expect(sumSessionsDurationTable({})).toBe(0);
  });

  test("single session", () => {
    const table = {
      row1: {
        sessionId: "s1",
        distractionCount: 0,
        start: "2025-01-01T00:00:00.000Z",
        end: "2025-01-01T00:01:00.000Z",
      },
    };
    expect(sumSessionsDurationTable(table)).toBe(60);
  });

  test("multiple sessions sum correctly", () => {
    const table = {
      row1: {
        sessionId: "s1",
        distractionCount: 0,
        start: "2025-01-01T00:00:00.000Z",
        end: "2025-01-01T00:01:00.000Z",
      },
      row2: {
        sessionId: "s1",
        distractionCount: 0,
        start: "2025-01-01T00:02:00.000Z",
        end: "2025-01-01T00:03:00.000Z",
      },
    };
    expect(sumSessionsDurationTable(table)).toBe(120);
  });

  test("in-progress session uses current time", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2025-01-01T00:00:30.000Z"));

    const table = {
      row1: {
        sessionId: "s1",
        distractionCount: 0,
        start: "2025-01-01T00:00:00.000Z",
      },
    };
    expect(sumSessionsDurationTable(table)).toBe(30);

    jest.useRealTimers();
  });

  test("three or more sub-sessions of differing lengths sum correctly", () => {
    // 60s + 90s + 150s + 5s = 305s
    const table = {
      row1: makeRow("2025-01-01T00:00:00.000Z", "2025-01-01T00:01:00.000Z"),
      row2: makeRow("2025-01-01T00:03:00.000Z", "2025-01-01T00:04:30.000Z"),
      row3: makeRow("2025-01-01T00:10:00.000Z", "2025-01-01T00:12:30.000Z"),
      row4: makeRow("2025-01-01T00:20:00.000Z", "2025-01-01T00:20:05.000Z"),
    };
    expect(sumSessionsDurationTable(table)).toBe(305);
  });

  test("sums sub-milliseconds across sub-sessions before flooring to seconds", () => {
    // 400ms + 400ms + 400ms = 1200ms => 1s. Flooring per sub-session would give 0.
    const table = {
      row1: makeRow("2025-01-01T00:00:00.000Z", "2025-01-01T00:00:00.400Z"),
      row2: makeRow("2025-01-01T00:01:00.000Z", "2025-01-01T00:01:00.400Z"),
      row3: makeRow("2025-01-01T00:02:00.000Z", "2025-01-01T00:02:00.400Z"),
    };
    expect(sumSessionsDurationTable(table)).toBe(1);
  });

  test("three sub-sessions with the last in progress count up to now", () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2025-01-01T00:10:00.000Z"));

    // 60s + 120s + 30s (in progress) = 210s
    const table = {
      row1: makeRow("2025-01-01T00:00:00.000Z", "2025-01-01T00:01:00.000Z"),
      row2: makeRow("2025-01-01T00:05:00.000Z", "2025-01-01T00:07:00.000Z"),
      row3: makeRow("2025-01-01T00:09:30.000Z"),
    };
    expect(sumSessionsDurationTable(table)).toBe(210);

    jest.useRealTimers();
  });
});

describe("sumSessionsDuration", () => {
  test("empty array returns 0", () => {
    expect(sumSessionsDuration([])).toBe(0);
  });

  test("single session returns correct seconds", () => {
    const sessions = [
      makeSession("2025-01-01T00:00:00.000Z", "2025-01-01T00:01:00.000Z"),
    ];
    expect(sumSessionsDuration(sessions)).toBe(60);
  });

  // BUG #02: divides by 1000 on every reduce iteration instead of once at end.
  // Correct answer is 120 seconds; bug produces 60.
  // See .scratch/bugs/issues/02-accumulator-bug-in-sum-sessions-duration.md
  test("multiple sessions sum correctly (bug #02: accumulator divides inside reduce)", () => {
    const sessions = [
      makeSession("2025-01-01T00:00:00.000Z", "2025-01-01T00:01:00.000Z"),
      makeSession("2025-01-01T00:02:00.000Z", "2025-01-01T00:03:00.000Z"),
    ];
    expect(sumSessionsDuration(sessions)).toBe(120);
  });

  describe("with an in-progress sub-session (no end)", () => {
    beforeEach(() => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date("2025-01-01T00:10:00.000Z"));
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    test("counts the in-progress sub-session up to now", () => {
      const sessions = [makeSession("2025-01-01T00:09:15.000Z", undefined)];
      expect(sumSessionsDuration(sessions)).toBe(45);
    });

    test("adds the in-progress sub-session to earlier finished sub-sessions, excluding paused time", () => {
      // Ran 00:00–00:01 (60s), paused, resumed 00:05–00:07 (120s),
      // paused, resumed at 00:09:30 and still running at 00:10 (30s).
      const sessions = [
        makeSession("2025-01-01T00:00:00.000Z", "2025-01-01T00:01:00.000Z"),
        makeSession("2025-01-01T00:05:00.000Z", "2025-01-01T00:07:00.000Z"),
        makeSession("2025-01-01T00:09:30.000Z", undefined),
      ];
      expect(sumSessionsDuration(sessions)).toBe(210);
    });

    test("advancing the clock grows the in-progress total", () => {
      const sessions = [makeSession("2025-01-01T00:09:00.000Z", undefined)];
      expect(sumSessionsDuration(sessions)).toBe(60);

      jest.advanceTimersByTime(15_000);

      expect(sumSessionsDuration(sessions)).toBe(75);
    });
  });
});
