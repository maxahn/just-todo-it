import type { SummarySession } from "./summarizeSubtasks";

type SessionRow = Record<string, unknown>;

/**
 * The task's Sessions that belong to a single Occurrence (ADR 0006), as the
 * slices the summary rollups need. A Session matches when its `taskId` is the
 * task and its `occurrenceDate` equals `occurrenceDate`; an absent value on
 * either side resolves to `""`, so non-recurring / undated tasks are unaffected.
 */
export function sessionsForOccurrence(
  sessionTable: Record<string, SessionRow>,
  taskId: string,
  occurrenceDate: string | undefined,
): SummarySession[] {
  const target = occurrenceDate ?? "";
  return Object.entries(sessionTable)
    .filter(
      ([, row]) =>
        row.taskId === taskId &&
        ((row.occurrenceDate as string | undefined) ?? "") === target,
    )
    .map(([id, row]) => ({
      id,
      ...(row.subtaskId ? { subtaskId: row.subtaskId as string } : {}),
    }));
}
