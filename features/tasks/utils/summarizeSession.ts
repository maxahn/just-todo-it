import { parseISO } from "date-fns";
import {
  summarizeSubtasks,
  type BreakdownSummary,
  type SummarySession,
  type SummaryDistraction,
} from "./summarizeSubtasks";
import type { Subtask } from "../types";
import { subSessionMs } from "./sessionRollups";

export type SessionSubSession = {
  sessionId?: string;
  start: string;
  end?: string;
};

export type SessionDistraction = {
  timestamp: string;
  sessionId?: string;
};

export type SummarizeSessionInput = {
  subSessions: SessionSubSession[];
  distractions: SessionDistraction[];
  estimatedDuration?: number;
  subtasks?: Subtask[];
  sessions?: SummarySession[];
  /** Instant a running Sub-Session counts up to; defaults to now. */
  now?: number;
};

export type TimelineEvent = {
  offsetMs: number;
};

export type TimelinePause = {
  startOffsetMs: number;
  endOffsetMs: number;
};

export type SessionTimeline = {
  sessionStartMs: number;
  sessionEndMs: number;
  events: TimelineEvent[];
  pauses: TimelinePause[];
};

export type SessionSummary = {
  totalTimeMs: number;
  estimatedDurationMs?: number;
  metEstimate: boolean | null;
  totalDistractions: number;
  timeline: SessionTimeline;
  breakdown?: BreakdownSummary;
};

export function summarizeSession(
  input: SummarizeSessionInput,
): SessionSummary {
  const {
    subSessions,
    distractions,
    estimatedDuration,
    subtasks,
    sessions,
    now,
  } = input;
  const resolvedNow = now ?? Date.now();

  const totalTimeMs = subSessions.reduce(
    (acc, ss) => acc + subSessionMs(ss, resolvedNow),
    0,
  );

  const estimatedDurationMs =
    estimatedDuration !== undefined ? estimatedDuration * 60_000 : undefined;

  const metEstimate =
    estimatedDurationMs !== undefined ? totalTimeMs <= estimatedDurationMs : null;

  const sorted = [...subSessions].sort(
    (a, b) => parseISO(a.start).getTime() - parseISO(b.start).getTime(),
  );

  const sessionStartMs = sorted.length
    ? parseISO(sorted[0].start).getTime()
    : 0;
  const lastEnd = sorted.length ? sorted[sorted.length - 1].end : undefined;
  const sessionEndMs = sorted.length
    ? lastEnd
      ? parseISO(lastEnd).getTime()
      : resolvedNow
    : 0;

  const events: TimelineEvent[] = distractions.map((d) => ({
    offsetMs: parseISO(d.timestamp).getTime() - sessionStartMs,
  }));

  const pauses: TimelinePause[] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const prevEnd = sorted[i].end;
    const nextStart = sorted[i + 1].start;
    if (prevEnd) {
      pauses.push({
        startOffsetMs: parseISO(prevEnd).getTime() - sessionStartMs,
        endOffsetMs: parseISO(nextStart).getTime() - sessionStartMs,
      });
    }
  }

  const breakdown =
    subtasks && subtasks.length > 0 && sessions
      ? summarizeSubtasks({
          subtasks,
          sessions,
          subSessions: subSessions.map((ss) => ({
            sessionId: ss.sessionId ?? "",
            start: ss.start,
            ...(ss.end ? { end: ss.end } : {}),
          })),
          distractions: distractions
            .filter((d): d is SessionDistraction & { sessionId: string } =>
              Boolean(d.sessionId),
            )
            .map((d) => ({ sessionId: d.sessionId })),
          now: resolvedNow,
        })
      : undefined;

  return {
    totalTimeMs,
    ...(estimatedDurationMs !== undefined ? { estimatedDurationMs } : {}),
    metEstimate,
    totalDistractions: distractions.length,
    timeline: {
      sessionStartMs,
      sessionEndMs,
      events,
      pauses,
    },
    ...(breakdown ? { breakdown } : {}),
  };
}
