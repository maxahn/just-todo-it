import {
  getHumanReadableDate,
  parseFromDateString,
} from "@/util/date/parseFromDate";
import { Button, ButtonIcon, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { ChevronsRightIcon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { ListTree, Play, Repeat } from "lucide-react-native";
import { useState } from "react";
import { StatusChip } from "@/components/tempo";
import { BreakdownSheet } from "./BreakdownSheet";
import { CompleteWithSubtasksDialog } from "./CompleteWithSubtasksDialog";
import { FlexibleDurationInput } from "./FlexibleDurationInput";
import { MarkCompleteButton } from "./Buttons/MarkCompleteButton";
import { useActiveTask } from "../hooks/useActiveTask";
import { useBreakdown } from "../hooks/useBreakdown";
import { useCompleteWithSubtasks } from "../hooks/useCompleteWithSubtasks";
import { useSession } from "../hooks/useSession";
import { useRow } from "tinybase/ui-react";
import { TASK_EXTRA_TABLE_ID, TASK_TABLE_ID } from "@/store";
import { isOverdue } from "../utils/isOverdue";
import { useRecurringTaskStats } from "../hooks/useRecurringTaskStats";
import type { Task, TaskExtra } from "../types";

type MissionTaskProps = {
  id: string;
  onDefer: () => void;
};

export function MissionTask({ id, onDefer }: MissionTaskProps) {
  const task = useRow(TASK_TABLE_ID, id) as Task;
  const taskExtra = useRow(TASK_EXTRA_TABLE_ID, id) as TaskExtra;
  const { content, description } = task;
  const dueDate = task?.dueDate ? parseFromDateString(task.dueDate) : null;
  const overdue = isOverdue(dueDate);

  const { isCompleting, complete, start } = useSession();
  const { setEstimatedDuration } = useActiveTask();
  const { getFirstIncompleteSubtaskId, getSubtasks } = useBreakdown();

  // Pre-session breakdown entry point (User Stories 3, 23). When the task is
  // already broken down we only reflect that — breakdowns are permanent, so the
  // action disables rather than reopening the sheet.
  const [isBreakdownOpen, setIsBreakdownOpen] = useState(false);
  const subtasks = getSubtasks(id);
  const hasBreakdown = subtasks.length > 0;
  const completedSubtaskCount = subtasks.filter((s) => s.isCompleted).length;
  const incompleteSubtaskCount = subtasks.length - completedSubtaskCount;

  const estimatedDuration = taskExtra?.estimatedDuration;
  const recurringStats = useRecurringTaskStats(id, estimatedDuration);
  const stats = task?.dueIsRecurring ? recurringStats : null;
  // Single source for the avg/beat color: success when under estimate,
  // warning when over, and no color when there is no estimate to judge against.
  const avgColor =
    estimatedDuration != null && stats
      ? stats.avgMinutes <= estimatedDuration
        ? "text-success-500"
        : "text-warning-500"
      : "";

  const handleCompleteTask = async () => {
    try {
      if (!id) throw new Error("No active task");
      await complete(id);
    } catch (error) {
      console.log({ error });
    }
  };

  // Direct completion with incomplete subtasks remaining confirms first
  // (ticket 09); a task with no breakdown completes immediately as before. The
  // confirm state, 1-vs-N copy and subtask marking live in the shared seam.
  const completeFlow = useCompleteWithSubtasks({
    taskId: id,
    hasBreakdown,
    incompleteSubtaskCount,
    onComplete: handleCompleteTask,
  });

  const handleStartTask = async () => {
    // A pre-broken-down task resumes on its first incomplete subtask (US 23);
    // a task with no breakdown gets a bare, unattributed session.
    start(id, getFirstIncompleteSubtaskId(id));
  };

  return (
    <Card className="rounded-xl p-6 gap-4" variant="filled">
      <HStack className="justify-between items-center">
        <Text className="text-2xl font-bold">Current Task</Text>
      </HStack>
      <Card className="rounded-xl p-6 mt-3 gap-2">
        {task?.dueIsRecurring ? (
          <StatusChip label="Recurring" tone="neutral" icon={Repeat} />
        ) : null}
        <Text className="text-xl font-bold">{content}</Text>
        {task?.dueDate ? (
          <HStack className="gap-2">
            <Text
              size="sm"
              className={`text-right font-bold ${overdue ? "text-error-600" : "text-success-500"} `}
            >
              {getHumanReadableDate(task.dueDate)}
            </Text>
          </HStack>
        ) : null}
        {description ? (
          <Text size="md" className="text-typography-500">
            {description}
          </Text>
        ) : null}
      </Card>
      <VStack className="gap-1.5">
        <Text className="text-sm text-typography-500">Estimate</Text>
        {estimatedDuration != null ? (
          <VStack className="gap-1.5">
            <FlexibleDurationInput
              value={estimatedDuration}
              onChange={(mins) => setEstimatedDuration(id, mins)}
            />
            <Button
              size="sm"
              variant="link"
              action="secondary"
              onPress={() => setEstimatedDuration(id, null)}
            >
              <ButtonText>Remove estimate</ButtonText>
            </Button>
          </VStack>
        ) : (
          <Button
            size="sm"
            variant="outline"
            action="secondary"
            onPress={() => setEstimatedDuration(id, 25)}
          >
            <ButtonText>Add estimate</ButtonText>
          </Button>
        )}
      </VStack>
      {stats ? (
        <HStack className="justify-between items-center">
          <Text className={`font-bold ${avgColor}`}>
            Avg: {stats.avgMinutes}m
          </Text>
          {stats.beatCount != null ? (
            <Text className={`font-bold ${avgColor}`}>
              {stats.beatCount}/{stats.totalCount} under estimate
            </Text>
          ) : null}
        </HStack>
      ) : null}
      {hasBreakdown ? (
        <Button
          action="secondary"
          variant="outline"
          isDisabled
          onPress={() => {}}
        >
          <ButtonIcon as={ListTree} />
          <ButtonText>
            Broken down into {subtasks.length} subtasks ({completedSubtaskCount}/
            {subtasks.length})
          </ButtonText>
        </Button>
      ) : (
        <Button
          action="secondary"
          variant="outline"
          onPress={() => setIsBreakdownOpen(true)}
        >
          <ButtonIcon as={ListTree} />
          <ButtonText>Break down into subtasks</ButtonText>
        </Button>
      )}
      <VStack className="gap-2">
        <HStack className="flex gap-2">
          <Button size="xl" className="flex-1" onPress={handleStartTask}>
            <ButtonIcon as={Play} className="text-typography-0 mr-1" />
            <ButtonText>Start Task</ButtonText>
          </Button>
          <Button size="xl" action="secondary" onPress={onDefer}>
            <ButtonIcon as={ChevronsRightIcon} />
            <ButtonText>Defer</ButtonText>
          </Button>
        </HStack>
        <MarkCompleteButton
          onPress={completeFlow.requestComplete}
          isDisabled={isCompleting}
        />
      </VStack>
      <BreakdownSheet
        taskId={id}
        isOpen={isBreakdownOpen}
        onClose={() => setIsBreakdownOpen(false)}
      />
      <CompleteWithSubtasksDialog
        isOpen={completeFlow.showConfirm}
        onClose={completeFlow.cancel}
        onConfirm={completeFlow.confirm}
        incompleteSubtaskCount={incompleteSubtaskCount}
        isCompleting={isCompleting}
      />
    </Card>
  );
}
