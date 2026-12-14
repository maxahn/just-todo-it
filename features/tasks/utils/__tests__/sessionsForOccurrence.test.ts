import { sessionsForOccurrence } from "../sessionsForOccurrence";

describe("sessionsForOccurrence", () => {
  const table = {
    prev: { taskId: "t1", occurrenceDate: "2026-12-13" },
    curr: { taskId: "t1", occurrenceDate: "2026-12-14", subtaskId: "st1" },
    curr2: { taskId: "t1", occurrenceDate: "2026-12-14" },
    legacy: { taskId: "t1" },
    other: { taskId: "t2", occurrenceDate: "2026-12-14" },
  };

  it("keeps only the task's sessions for the given occurrence (excludes prior occurrences)", () => {
    expect(sessionsForOccurrence(table, "t1", "2026-12-14")).toEqual([
      { id: "curr", subtaskId: "st1" },
      { id: "curr2" },
    ]);
  });

  it("treats an absent occurrenceDate as matching another absent one", () => {
    expect(sessionsForOccurrence(table, "t1", undefined)).toEqual([
      { id: "legacy" },
    ]);
  });
});
