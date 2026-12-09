import { Card } from "@/components/ui/card";
import { Divider } from "@/components/ui/divider";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import {
  DISTRACTION_TABLE_ID,
  SESSION_TABLE_ID,
  SUBTASK_TABLE_ID,
  SUB_SESSION_TABLE_ID,
  TASK_TABLE_ID,
} from "@/store";
import { useCell, useTable } from "tinybase/ui-react";
import type { Subtask } from "../types";
import { rowToSubtask } from "../utils/rowToSubtask";
import { secondsToFormattedTime } from "../utils/formatTime";
import {
  summarizeSubtasks,
  type SummaryDistraction,
  type SummarySession,
  type SummarySubSession,
} from "../utils/summarizeSubtasks";

const formatTimeMs = (timeMs: number) =>
  secondsToFormattedTime(Math.round(timeMs / 1000));

/**
 * Per-subtask completion summary (User Stories 22, 24): for a broken-down
 * parent task, lists each subtask's name, time spent, and distraction count,
 * plus the parent totals across all subtasks.
 *
 * Purely presentational over the store — it reads the parent's subtasks,
 * sessions, sub-sessions and distractions and defers the rollup to the pure,
 * unit-tested {@link summarizeSubtasks} helper. It does not drive the
 * completion flow: tickets 08/09 surface it once the parent is completed by
 * rendering `<SubtaskCompletionSummary taskId={...} />`.
 */
export type SubtaskCompletionSummaryProps = {
  /** The broken-down parent task whose subtasks are summarised. */
  taskId: string;
};

export function SubtaskCompletionSummary({
  taskId,
}: SubtaskCompletionSummaryProps) {
  const subtaskTable = useTable(SUBTASK_TABLE_ID);
  const sessionTable = useTable(SESSION_TABLE_ID);
  const subSessionTable = useTable(SUB_SESSION_TABLE_ID);
  const distractionTable = useTable(DISTRACTION_TABLE_ID);
  // Defensive occurrence filter (ADR 0006): this summary is rendered pre-sync
  // so prior-occurrence sessions aren't expected here, but keeping it in
  // lockstep with useActiveSessionsQuery and useTaskTimeSpent avoids a latent
  // mismatch if the mount point ever moves.
  const taskDueDate =
    (useCell(TASK_TABLE_ID, taskId, "dueDate") as string | undefined) ?? "";

  const subtasks: Subtask[] = Object.entries(subtaskTable)
    .filter(([, row]) => row.parentTaskId === taskId)
    .map(([id, row]) => rowToSubtask(id, row));

  // The parent's sessions, and the set of their ids, so sub-sessions and
  // distractions can be narrowed to this task before the rollup.
  const sessions: SummarySession[] = Object.entries(sessionTable)
    .filter(
      ([, row]) =>
        row.taskId === taskId &&
        ((row.occurrenceDate as string | undefined) ?? "") === taskDueDate,
    )
    .map(([id, row]) => ({
      id,
      ...(row.subtaskId ? { subtaskId: row.subtaskId as string } : {}),
    }));
  const sessionIds = new Set(sessions.map((session) => session.id));

  const subSessions: SummarySubSession[] = Object.values(subSessionTable)
    .filter((row) => sessionIds.has(row.sessionId as string))
    .map((row) => ({
      sessionId: row.sessionId as string,
      start: row.start as string,
      ...(row.end ? { end: row.end as string } : {}),
    }));

  const distractions: SummaryDistraction[] = Object.values(distractionTable)
    .filter((row) => sessionIds.has(row.sessionId as string))
    .map((row) => ({ sessionId: row.sessionId as string }));

  const summary = summarizeSubtasks({
    subtasks,
    sessions,
    subSessions,
    distractions,
  });

  if (summary.subtasks.length === 0) return null;

  return (
    <Card className="p-4">
      <VStack className="gap-3">
        <Heading size="sm">Where the time went</Heading>

        <VStack className="gap-2">
          {summary.subtasks.map((row) => (
            <HStack key={row.subtaskId} className="items-center gap-3">
              <Text className="flex-1" numberOfLines={1}>
                {row.name}
              </Text>
              {row.distractions > 0 ? (
                <Text className="text-sm text-typography-400">
                  {row.distractions}{" "}
                  {row.distractions === 1 ? "distraction" : "distractions"}
                </Text>
              ) : null}
              <Text className="text-typography-500 font-medium">
                {formatTimeMs(row.timeMs)}
              </Text>
            </HStack>
          ))}
        </VStack>

        <Divider />

        <HStack className="items-center gap-3">
          <Text className="flex-1 font-bold">Total</Text>
          {summary.totalDistractions > 0 ? (
            <Text className="text-sm text-typography-400">
              {summary.totalDistractions}{" "}
              {summary.totalDistractions === 1
                ? "distraction"
                : "distractions"}
            </Text>
          ) : null}
          <Text className="font-bold">{formatTimeMs(summary.totalTimeMs)}</Text>
        </HStack>
      </VStack>
    </Card>
  );
}
