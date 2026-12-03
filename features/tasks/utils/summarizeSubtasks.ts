import { parseISO } from "date-fns";
import type { Subtask } from "../types";

/**
 * The slice of a Session this rollup needs: its id and the subtask it is
 * attributed to. A pre-breakdown session simply omits `subtaskId`.
 */
export type SummarySession = {
  id: string;
  subtaskId?: string;
};

/** The slice of a Sub-Session this rollup needs: which session, and its span. */
export type SummarySubSession = {
  sessionId: string;
  start: string;
  end?: string;
};

/** The slice of a Distraction this rollup needs: which session logged it. */
export type SummaryDistraction = {
  sessionId: string;
};

export type SummarizeSubtasksInput = {
  subtasks: Subtask[];
  sessions: SummarySession[];
  subSessions: SummarySubSession[];
  distractions: SummaryDistraction[];
};

/** One subtask's line in the completion summary. */
export type SubtaskSummaryRow = {
  subtaskId: string;
  name: string;
  timeMs: number;
  distractions: number;
};

/** Per-subtask rows (in subtask `order`) plus the parent totals across them. */
export type BreakdownSummary = {
  subtasks: SubtaskSummaryRow[];
  totalTimeMs: number;
  totalDistractions: number;
};

/** Duration of one sub-session in ms; an unfinished one counts up to now. */
const subSessionDurationMs = (subSession: SummarySubSession): number => {
  const end = subSession.end ?? new Date().toISOString();
  return parseISO(end).getTime() - parseISO(subSession.start).getTime();
};

/**
 * Pure per-subtask rollup for the completion summary (User Stories 22, 24).
 *
 * Time is the sum of the sub-sessions of the subtask's sessions; distractions
 * are the distractions logged against those sessions. A session (and therefore
 * its sub-sessions and distractions) belongs to a subtask via `subtaskId`, so
 * anything attributed to the active session at the time — including
 * distractions — rolls up automatically once that session carries a
 * `subtaskId`. Sessions with no `subtaskId` (pre-breakdown) and sessions for
 * subtasks not in `subtasks` are ignored.
 *
 * Every supplied subtask appears, in `order`, even with no recorded time, so
 * the summary lists the whole breakdown. Full word `subtask` throughout;
 * distinct from `subSession` (a timer segment between pauses).
 */
export function summarizeSubtasks(
  input: SummarizeSubtasksInput,
): BreakdownSummary {
  const { subtasks, sessions, subSessions, distractions } = input;

  // sessionId -> subtaskId, only for sessions attributed to a subtask.
  const sessionToSubtask = new Map<string, string>();
  for (const session of sessions) {
    if (session.subtaskId) sessionToSubtask.set(session.id, session.subtaskId);
  }

  const rows = new Map<string, SubtaskSummaryRow>();
  const ordered = [...subtasks].sort((a, b) => a.order - b.order);
  for (const subtask of ordered) {
    rows.set(subtask.id, {
      subtaskId: subtask.id,
      name: subtask.title,
      timeMs: 0,
      distractions: 0,
    });
  }

  for (const subSession of subSessions) {
    const subtaskId = sessionToSubtask.get(subSession.sessionId);
    if (!subtaskId) continue;
    const row = rows.get(subtaskId);
    if (!row) continue;
    row.timeMs += subSessionDurationMs(subSession);
  }

  for (const distraction of distractions) {
    const subtaskId = sessionToSubtask.get(distraction.sessionId);
    if (!subtaskId) continue;
    const row = rows.get(subtaskId);
    if (!row) continue;
    row.distractions += 1;
  }

  const subtaskRows = ordered.map((subtask) => rows.get(subtask.id)!);
  return {
    subtasks: subtaskRows,
    totalTimeMs: subtaskRows.reduce((acc, row) => acc + row.timeMs, 0),
    totalDistractions: subtaskRows.reduce(
      (acc, row) => acc + row.distractions,
      0,
    ),
  };
}
