import { computeRecurringTaskStats } from "../computeRecurringTaskStats";

describe("computeRecurringTaskStats", () => {
  test("empty array returns null", () => {
    expect(computeRecurringTaskStats([], 5)).toBeNull();
  });

  test("single completion under estimate returns beatCount 1", () => {
    // 120s = 2 min, estimate = 5 min
    const result = computeRecurringTaskStats([120], 5);
    expect(result).toEqual({ avgMinutes: 2, beatCount: 1, totalCount: 1 });
  });

  test("single completion over estimate returns beatCount 0", () => {
    // 600s = 10 min, estimate = 5 min
    const result = computeRecurringTaskStats([600], 5);
    expect(result).toEqual({ avgMinutes: 10, beatCount: 0, totalCount: 1 });
  });

  test("completion exactly equal to estimate counts as beat", () => {
    // 300s = 5 min, estimate = 5 min => beat (<=)
    const result = computeRecurringTaskStats([300], 5);
    expect(result).toEqual({ avgMinutes: 5, beatCount: 1, totalCount: 1 });
  });

  test("completion 1 second over estimate counts as miss", () => {
    // 301s, estimate = 5 min = 300s => miss
    const result = computeRecurringTaskStats([301], 5);
    expect(result).toEqual({ avgMinutes: 5, beatCount: 0, totalCount: 1 });
  });

  test("multiple completions return correct average and beat count", () => {
    // 120s (2m, beat) + 360s (6m, miss), estimate = 5 min
    // avg = (120 + 360) / 2 / 60 = 4m
    const result = computeRecurringTaskStats([120, 360], 5);
    expect(result).toEqual({ avgMinutes: 4, beatCount: 1, totalCount: 2 });
  });

  test("rounding: average of 90s and 150s = 120s = 2m", () => {
    // (90 + 150) / 2 = 120s = 2.0m => rounds to 2
    const result = computeRecurringTaskStats([90, 150], 5);
    expect(result).toEqual({ avgMinutes: 2, beatCount: 2, totalCount: 2 });
  });

  test("5 completions with mixed beat/miss return correct fraction", () => {
    // estimate = 10 min = 600s
    // 500s (beat), 700s (miss), 600s (beat, exactly equal),
    // 300s (beat), 900s (miss)
    // avg = (500 + 700 + 600 + 300 + 900) / 5 = 3000 / 5 = 600s = 10m
    // beatCount = 3 (500, 600, 300)
    const result = computeRecurringTaskStats([500, 700, 600, 300, 900], 10);
    expect(result).toEqual({ avgMinutes: 10, beatCount: 3, totalCount: 5 });
  });

  describe("missing estimate", () => {
    test("no estimate returns avg/total with beatCount null", () => {
      // avg = (120 + 360) / 2 / 60 = 4m, no estimate => no beat rate
      const result = computeRecurringTaskStats([120, 360]);
      expect(result).toEqual({ avgMinutes: 4, beatCount: null, totalCount: 2 });
    });

    test("explicit undefined estimate returns beatCount null, no NaN", () => {
      const result = computeRecurringTaskStats([600], undefined);
      expect(result).toEqual({ avgMinutes: 10, beatCount: null, totalCount: 1 });
      expect(Number.isNaN(result!.beatCount as number)).toBe(false);
    });

    test("empty array still returns null even without estimate", () => {
      expect(computeRecurringTaskStats([])).toBeNull();
    });
  });

  describe("edge cases", () => {
    test("half-minute rounding: 90s averages to 2m (Math.round rounds 1.5 up)", () => {
      // 90s / 60 = 1.5 → Math.round(1.5) = 2
      const result = computeRecurringTaskStats([90], 5);
      expect(result).toEqual({ avgMinutes: 2, beatCount: 1, totalCount: 1 });
    });

    test("sub-minute completion: 15s averages to 0m", () => {
      // 15s / 60 = 0.25 → Math.round(0.25) = 0
      const result = computeRecurringTaskStats([15], 5);
      expect(result).toEqual({ avgMinutes: 0, beatCount: 1, totalCount: 1 });
    });

    test("very long completion: 7200s (2 hours) with 25m estimate", () => {
      const result = computeRecurringTaskStats([7200], 25);
      expect(result).toEqual({ avgMinutes: 120, beatCount: 0, totalCount: 1 });
    });

    test("all completions beat estimate: beatCount equals totalCount", () => {
      const result = computeRecurringTaskStats([60, 120, 180, 240, 300], 10);
      expect(result!.beatCount).toBe(result!.totalCount);
      expect(result!.beatCount).toBe(5);
    });

    test("all completions miss estimate: beatCount is 0", () => {
      // estimate = 1 min = 60s, all completions are over
      const result = computeRecurringTaskStats([120, 180, 240, 300, 360], 1);
      expect(result!.beatCount).toBe(0);
      expect(result!.totalCount).toBe(5);
    });
  });
});
