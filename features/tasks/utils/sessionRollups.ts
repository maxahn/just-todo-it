import { parseISO } from "date-fns";

/**
 * Session-rollups module — the single owner of Recorded Time math (GLOSSARY:
 * "Recorded Time", "Session", "Sub-Session"). Pure core: it accepts already-read
 * flat slices and returns numbers in milliseconds, with `now` injected so tests
 * are deterministic (no fake timers). Flooring, seconds and formatting stay at
 * the edges (see `formatDuration`). The reactive read hooks in
 * `store/hooks/queries` adapt the TinyBase tables to these slices and delegate
 * here — the duration atom, the Session -> Sub-Session join, and Completion-Time
 * extraction all live in this one place.
 */

/** The slice of a Sub-Session the rollups need: which session, and its span. */
export type RollupSubSession = {
  sessionId?: string;
  start: string;
  end?: string;
};

/** The slice of a Session the rollups need: its id, task, and completion. */
export type RollupSession = {
  id: string;
  taskId?: string;
  completedAt?: string;
};

/** A half-open time window in epoch milliseconds. */
export type Window = { start: number; end: number };

const ms = (iso: string): number => parseISO(iso).getTime();

/**
 * Recorded Time of a single Sub-Session, in milliseconds. A running
 * sub-session (no `end`) counts up to `now`. A span whose `end` precedes its
 * `start` (clock skew across a pause/resume) contributes 0, never a negative.
 */
export function subSessionMs(
  ss: RollupSubSession,
  now: number = Date.now(),
): number {
  const start = ms(ss.start);
  const end = ss.end ? ms(ss.end) : now;
  return Math.max(0, end - start);
}

/** Recorded Time of one Sub-Session clipped to `window`; 0 when it falls outside. */
function subSessionMsWithin(
  ss: RollupSubSession,
  window: Window,
  now: number,
): number {
  const start = Math.max(ms(ss.start), window.start);
  const end = Math.min(ss.end ? ms(ss.end) : now, window.end);
  return Math.max(0, end - start);
}

/**
 * Total Recorded Time across the given Sub-Sessions, in milliseconds. With a
 * `window`, each span is clipped to it (the "time today" case); without one,
 * the plain total. Running sub-sessions count to `now`. Sub-milliseconds are
 * summed before any flooring happens at the caller's edge.
 */
export function durationWithin(
  subSessions: RollupSubSession[],
  window?: Window,
  now: number = Date.now(),
): number {
  return subSessions.reduce(
    (acc, ss) =>
      acc +
      (window ? subSessionMsWithin(ss, window, now) : subSessionMs(ss, now)),
    0,
  );
}

/**
 * The Sub-Sessions belonging to a task — the Session -> Sub-Session join.
 * A sub-session belongs to the task when its `sessionId` names one of the
 * task's sessions.
 */
export function subSessionsForTask(
  taskId: string,
  sessions: RollupSession[],
  subSessions: RollupSubSession[],
): RollupSubSession[] {
  const sessionIds = new Set(
    sessions.filter((s) => s.taskId === taskId).map((s) => s.id),
  );
  return subSessions.filter(
    (ss) => ss.sessionId !== undefined && sessionIds.has(ss.sessionId),
  );
}

/** Total Recorded Time for a task across all its Sessions, in milliseconds. */
export function taskMs(
  taskId: string,
  sessions: RollupSession[],
  subSessions: RollupSubSession[],
  now: number = Date.now(),
): number {
  return durationWithin(
    subSessionsForTask(taskId, sessions, subSessions),
    undefined,
    now,
  );
}

/**
 * Completion Times for a task, newest first: one Recorded Time (milliseconds)
 * per completed Session — a session with a (non-empty) `completedAt`. `limit`
 * keeps the most recent N by `completedAt`. Only ended sub-sessions count: a
 * historical completion is the time actually recorded, so a stray running
 * sub-session on a completed session contributes nothing (and the
 * running-counts-to-now branch never fires here).
 */
export function completionTimesMs(
  taskId: string,
  sessions: RollupSession[],
  subSessions: RollupSubSession[],
  options: { limit?: number } = {},
): number[] {
  const completed = sessions
    .filter((s) => s.taskId === taskId && s.completedAt)
    .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));
  const chosen =
    options.limit !== undefined ? completed.slice(0, options.limit) : completed;
  return chosen.map((session) =>
    durationWithin(
      subSessions.filter((ss) => ss.sessionId === session.id && ss.end),
    ),
  );
}
