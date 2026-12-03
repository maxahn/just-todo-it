import {
  getHumanReadableDate,
  parseFromDateString,
} from "@/util/date/parseFromDate";
import { Button, ButtonIcon, ButtonText } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { HStack } from "@/components/ui/hstack";
import { ChevronsRightIcon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { Heading } from "@/components/ui/heading";
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
} from "@/components/ui/alert-dialog";
import { CheckIcon, Plus, Minus, ListTree } from "lucide-react-native";
import { useState } from "react";
import { BreakdownSheet } from "./BreakdownSheet";
import { useActiveTask } from "../hooks/useActiveTask";
import { useBreakdown } from "../hooks/useBreakdown";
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
  const { getFirstIncompleteSubtaskId, getSubtasks, completeParentWithSubtasks } =
    useBreakdown();

  // Pre-session breakdown entry point (User Stories 3, 23). When the task is
  // already broken down we only reflect that — breakdowns are permanent, so the
  // action disables rather than reopening the sheet.
  const [isBreakdownOpen, setIsBreakdownOpen] = useState(false);
  // Direct completion with incomplete subtasks remaining confirms first
  // (ticket 09); a task with no breakdown completes immediately as before.
  const [showCompleteConfirm, setShowCompleteConfirm] = useState(false);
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

  /**
   * Complete tapped. Confirm first when a breakdown still has incomplete
   * subtasks (ticket 09); otherwise complete immediately as before.
   */
  const handleCompletePress = () => {
    if (hasBreakdown && incompleteSubtaskCount > 0) {
      setShowCompleteConfirm(true);
      return;
    }
    handleCompleteTask();
  };

  /** Confirmed early completion: mark remaining subtasks done, then complete. */
  const handleConfirmCompleteWithSubtasks = async () => {
    setShowCompleteConfirm(false);
    completeParentWithSubtasks(id);
    await handleCompleteTask();
  };

  const handleIncrementDuration = (amount: number) => {
    // Nudges start from 0 when there is no estimate; nudging to <= 0 clears it.
    const next = (estimatedDuration ?? 0) + amount;
    setEstimatedDuration(id, next <= 0 ? null : next);
  };

  const handleStartTask = async () => {
    // A pre-broken-down task resumes on its first incomplete subtask (US 23);
    // a task with no breakdown gets a bare, unattributed session.
    start(id, getFirstIncompleteSubtaskId(id));
  };

  return (
    <Card className="rounded-xl p-6 gap-4" variant="filled">
      <HStack className="justify-between items-center">
        <Text className="text-2xl font-bold">Current Task</Text>
        <Button
          action="positive"
          variant="outline"
          size="sm"
          className="rounded-full h-8 w-8"
          isDisabled={isCompleting}
          onPress={handleCompletePress}
        >
          <ButtonIcon as={CheckIcon} />
        </Button>
      </HStack>
      <Card className="rounded-xl p-6 mt-3 ">
        <Text className="text-xl font-bold">{content}</Text>
        {task?.dueDate ? (
          <HStack className="gap-2">
            <Text
              size="sm"
              className={`text-right font-bold mt-2 ${overdue ? "text-error-600" : "text-success-500"} `}
            >
              {getHumanReadableDate(task.dueDate)}
            </Text>
          </HStack>
        ) : null}
        {description ? (
          <Text size="md" className="text-typography-500 mt-2">
            {description}
          </Text>
        ) : null}
      </Card>
      <HStack className="justify-between items-center">
        <Text>Time Estimation</Text>
        <HStack className="gap-2 items-center">
          <Button
            className="rounded-full w-1"
            onPress={() => handleIncrementDuration(-5)}
            action="secondary"
            variant="outline"
          >
            <ButtonIcon as={Minus} />
          </Button>
          <Text className="font-bold">
            {estimatedDuration != null ? `${estimatedDuration}m` : "Not set"}
          </Text>
          <Button
            className="rounded-full w-1"
            onPress={() => handleIncrementDuration(5)}
            action="secondary"
            variant="outline"
          >
            <ButtonIcon as={Plus} />
          </Button>
        </HStack>
      </HStack>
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
      <HStack className="flex gap-2">
        <Button size="xl" className="flex-1" onPress={handleStartTask}>
          <ButtonText>Start Task</ButtonText>
        </Button>
        <Button size="xl" action="secondary" onPress={onDefer}>
          <ButtonIcon as={ChevronsRightIcon} />
        </Button>
      </HStack>
      <BreakdownSheet
        taskId={id}
        isOpen={isBreakdownOpen}
        onClose={() => setIsBreakdownOpen(false)}
      />
      <AlertDialog
        isOpen={showCompleteConfirm}
        onClose={() => setShowCompleteConfirm(false)}
      >
        <AlertDialogBackdrop />
        <AlertDialogContent>
          <AlertDialogHeader>
            <Heading size="md">Complete task?</Heading>
          </AlertDialogHeader>
          <AlertDialogBody className="mt-2 mb-4">
            <Text>
              {incompleteSubtaskCount === 1
                ? "1 subtask is unfinished. Completing the task will mark it complete."
                : `${incompleteSubtaskCount} subtasks are unfinished. Completing the task will mark them complete.`}
            </Text>
          </AlertDialogBody>
          <AlertDialogFooter className="gap-2">
            <Button
              variant="outline"
              action="secondary"
              onPress={() => setShowCompleteConfirm(false)}
              isDisabled={isCompleting}
            >
              <ButtonText>Keep working</ButtonText>
            </Button>
            <Button
              action="positive"
              onPress={handleConfirmCompleteWithSubtasks}
              isDisabled={isCompleting}
            >
              <ButtonText>Complete task</ButtonText>
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
