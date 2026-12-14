import { useWindowDimensions } from "react-native";
import { Button, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Divider } from "@/components/ui/divider";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { ScrollViewScreenWrapper } from "@/components/ui/wrapper/ScreenWrapper";
import {
  DISTRACTION_TABLE_ID,
  SESSION_TABLE_ID,
  SUBTASK_TABLE_ID,
  SUB_SESSION_TABLE_ID,
  TASK_TABLE_ID,
} from "@/store";
import { useRow, useTable } from "tinybase/ui-react";
import type { Session, Subtask, Task } from "../types";
import { rowToSubtask } from "../utils/rowToSubtask";
import { secondsToFormattedTime } from "../utils/formatTime";
import { sessionsForOccurrence } from "../utils/sessionsForOccurrence";
import {
  summarizeSession,
  type SessionDistraction,
  type SessionSubSession,
} from "../utils/summarizeSession";
import type { SummarySession } from "../utils/summarizeSubtasks";
import { DistractionTimeline } from "./DistractionTimeline";

const formatTimeMs = (timeMs: number) =>
  secondsToFormattedTime(Math.round(timeMs / 1000));

interface SessionSummaryScreenProps {
  sessionId: string;
  taskId: string;
  onDone: () => void;
}

export function SessionSummaryScreen({
  sessionId,
  taskId,
  onDone,
}: SessionSummaryScreenProps) {
  const { width: screenWidth } = useWindowDimensions();
  const task = useRow(TASK_TABLE_ID, taskId) as Task;
  const session = useRow(SESSION_TABLE_ID, sessionId) as Session;

  const sessionTable = useTable(SESSION_TABLE_ID);
  const subSessionTable = useTable(SUB_SESSION_TABLE_ID);
  const distractionTable = useTable(DISTRACTION_TABLE_ID);
  const subtaskTable = useTable(SUBTASK_TABLE_ID);

  // Occurrence scope (ADR 0006): a recurring task keeps its id across
  // Occurrences, so only roll up sessions from the same Occurrence as the
  // session being summarised. Key on that session's own `occurrenceDate`
  // snapshot rather than `task.dueDate` — by the time this screen opens the
  // completion may have synced and advanced the task's dueDate. Absent on
  // either side resolves to "", so non-recurring tasks are unaffected.
  const taskSessions: SummarySession[] = sessionsForOccurrence(
    sessionTable,
    taskId,
    session?.occurrenceDate,
  );
  const taskSessionIds = new Set(taskSessions.map((s) => s.id));

  const subSessions: SessionSubSession[] = Object.values(subSessionTable)
    .filter((row) => taskSessionIds.has(row.sessionId as string))
    .map((row) => ({
      sessionId: row.sessionId as string,
      start: row.start as string,
      ...(row.end ? { end: row.end as string } : {}),
    }));

  const distractions: SessionDistraction[] = Object.values(distractionTable)
    .filter((row) => taskSessionIds.has(row.sessionId as string))
    .map((row) => ({
      timestamp: row.timestamp as string,
      sessionId: row.sessionId as string,
    }));

  const subtasks: Subtask[] = Object.entries(subtaskTable)
    .filter(([, row]) => row.parentTaskId === taskId)
    .map(([id, row]) => rowToSubtask(id, row));

  const summary = summarizeSession({
    subSessions,
    distractions,
    estimatedDuration: session.estimatedDuration,
    ...(subtasks.length > 0
      ? { subtasks, sessions: taskSessions }
      : {}),
  });

  const timelineWidth = Math.min(screenWidth - 64, 360);

  return (
    <ScrollViewScreenWrapper>
      <VStack className="flex-1 gap-6 py-6">
        <VStack className="items-center gap-1">
          <Text className="text-sm text-typography-400 uppercase tracking-wider">
            Session Complete
          </Text>
          <Heading size="xl" className="text-center">
            {task?.content}
          </Heading>
        </VStack>

        <Card className="p-4">
          <VStack className="gap-3">
            <Heading size="sm">Time</Heading>
            <HStack className="justify-between items-baseline">
              <VStack className="items-center flex-1">
                <Text className="text-3xl font-bold">
                  {formatTimeMs(summary.totalTimeMs)}
                </Text>
                <Text className="text-sm text-typography-400">Actual</Text>
              </VStack>
              {summary.estimatedDurationMs !== undefined ? (
                <VStack className="items-center flex-1">
                  <Text className="text-3xl font-bold text-typography-400">
                    {formatTimeMs(summary.estimatedDurationMs)}
                  </Text>
                  <Text className="text-sm text-typography-400">Estimate</Text>
                </VStack>
              ) : null}
            </HStack>
            {summary.metEstimate !== null ? (
              <VStack className="items-center">
                <Text
                  className={`text-sm font-medium ${summary.metEstimate ? "text-emerald-600" : "text-rose-600"}`}
                >
                  {summary.metEstimate
                    ? "Under estimate"
                    : "Over estimate"}
                </Text>
              </VStack>
            ) : (
              <VStack className="items-center">
                <Text className="text-sm text-typography-400">
                  No estimate set
                </Text>
              </VStack>
            )}
          </VStack>
        </Card>

        <Card className="p-4">
          <VStack className="gap-3">
            <HStack className="justify-between items-center">
              <Heading size="sm">Distractions</Heading>
              <Text className="text-2xl font-bold text-rose-500">
                {summary.totalDistractions}
              </Text>
            </HStack>
            {summary.totalDistractions > 0 ? (
              <VStack className="items-center">
                <DistractionTimeline
                  timeline={summary.timeline}
                  width={timelineWidth}
                />
                <HStack className="w-full justify-between px-4">
                  <Text className="text-xs text-typography-400">Start</Text>
                  <Text className="text-xs text-typography-400">End</Text>
                </HStack>
              </VStack>
            ) : (
              <Text className="text-sm text-typography-400">
                No distractions recorded
              </Text>
            )}
          </VStack>
        </Card>

        {summary.breakdown && summary.breakdown.subtasks.length > 0 ? (
          <Card className="p-4">
            <VStack className="gap-3">
              <Heading size="sm">Where the time went</Heading>
              <VStack className="gap-2">
                {summary.breakdown.subtasks.map((row) => (
                  <HStack key={row.subtaskId} className="items-center gap-3">
                    <Text className="flex-1" numberOfLines={1}>
                      {row.name}
                    </Text>
                    {row.distractions > 0 ? (
                      <Text className="text-sm text-typography-400">
                        {row.distractions}{" "}
                        {row.distractions === 1
                          ? "distraction"
                          : "distractions"}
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
                {summary.breakdown.totalDistractions > 0 ? (
                  <Text className="text-sm text-typography-400">
                    {summary.breakdown.totalDistractions}{" "}
                    {summary.breakdown.totalDistractions === 1
                      ? "distraction"
                      : "distractions"}
                  </Text>
                ) : null}
                <Text className="font-bold">
                  {formatTimeMs(summary.breakdown.totalTimeMs)}
                </Text>
              </HStack>
            </VStack>
          </Card>
        ) : null}

        <Button size="lg" action="primary" onPress={onDone}>
          <ButtonText>Done</ButtonText>
        </Button>
      </VStack>
    </ScrollViewScreenWrapper>
  );
}
