import {
  sumSessionsDurationTable,
  sumSessionsDuration,
} from "../sumSessionsDurationMs";

const makeSession = (startIso: string, endIso: string | undefined) => ({
  sessionId: "s1",
  distractionCount: 0,
  start: startIso,
  end: endIso,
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
});
