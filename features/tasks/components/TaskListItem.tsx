import { Card } from "@/components/ui/card";
import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import { Button, ButtonIcon, ButtonText } from "@/components/ui/button";
import { Pressable } from "@/components/ui/pressable";
import { Box } from "@/components/ui/box";
import { TASK_EXTRA_TABLE_ID, TASK_TABLE_ID } from "@/store";
import { useRow } from "tinybase/ui-react";
import { getPriorityBorderClass } from "../utils/getPriorityColor";
import {
  getHumanReadableDate,
  parseFromDateString,
} from "@/util/date/parseFromDate";
import { isOverdue } from "../utils/isOverdue";
import { useActiveTask } from "../hooks/useActiveTask";
import { useSession } from "../hooks/useSession";
import { useTaskTimeSpent } from "@/store/hooks/queries/useDashboard";
import {
  formatDurationMinutes,
  formatDurationSeconds,
} from "../utils/formatDuration";
import { Play, Check, Clock, ChevronLeft } from "lucide-react-native";
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  withTiming,
} from "react-native-reanimated";
import { FlexibleDurationInput } from "./FlexibleDurationInput";
import type { Task, TaskExtra } from "../types";

interface TaskListItemProps {
  id: string;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

export function TaskListItem({
  id,
  isExpanded,
  onToggleExpand,
}: TaskListItemProps) {
  const task = useRow(TASK_TABLE_ID, id) as Task;
  const taskExtra = useRow(TASK_EXTRA_TABLE_ID, id) as TaskExtra;
  const { setEstimatedDuration } = useActiveTask();
  const { isCompleting, complete, start } = useSession();
  const timeSpentSeconds = useTaskTimeSpent(id);

  const dueDate = task?.dueDate ? parseFromDateString(task.dueDate) : null;
  const overdue = isOverdue(dueDate);
  const estimatedDuration = taskExtra?.estimatedDuration;
  const priorityBorderClass = getPriorityBorderClass(task.priority);
  const hasTimeSpent = timeSpentSeconds > 0;

  const chevronRotation = useDerivedValue(() =>
    withTiming(isExpanded ? -90 : 0, { duration: 150 }),
  );
  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${chevronRotation.value}deg` }],
  }));

  const handleStartTimer = () => start(id);

  const handleComplete = async () => {
    try {
      await complete(id);
    } catch (error) {
      console.log({ error });
    }
  };

  return (
    <Card className={`border-l-4 ${priorityBorderClass} p-0`}>
      <Pressable onPress={onToggleExpand} className="p-4">
        <HStack className="items-center justify-between">
          <VStack className="flex-1 gap-0.5">
            <Text className="text-base font-bold" numberOfLines={1}>
              {task.content}
            </Text>
            <HStack className="items-center gap-2">
              {task.dueDate ? (
                <Text
                  className={`text-sm ${overdue ? "text-error-600 font-bold" : "text-typography-500"}`}
                >
                  {getHumanReadableDate(task.dueDate)}
                </Text>
              ) : null}
              {estimatedDuration != null ? (
                <HStack className="items-center gap-1">
                  <Clock size={12} color="#64748b" />
                  <Text className="text-sm text-typography-500">
                    {formatDurationMinutes(estimatedDuration)}
                  </Text>
                </HStack>
              ) : null}
            </HStack>
          </VStack>
          <Animated.View style={chevronStyle}>
            <ChevronLeft />
          </Animated.View>
        </HStack>
      </Pressable>

      {isExpanded ? (
        <VStack className="gap-3 border-t border-outline-200 px-4 pb-4 pt-3">
          {hasTimeSpent ? (
            <HStack className="items-center justify-between">
              <Text className="text-sm text-typography-500">Time worked</Text>
              <Text className="text-sm font-bold">
                {formatDurationSeconds(timeSpentSeconds)}
                {estimatedDuration != null
                  ? ` / ${formatDurationMinutes(estimatedDuration)}`
                  : ""}
              </Text>
            </HStack>
          ) : null}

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

          <VStack className="gap-2 pt-1">
            <Button size="lg" className="flex-1" onPress={handleStartTimer}>
              <ButtonIcon as={Play} className="text-typography-0 mr-1" />
              <ButtonText>Start Timer</ButtonText>
            </Button>
            <Button
              size="lg"
              className="flex-1"
              onPress={handleComplete}
              variant="outline"
              isDisabled={isCompleting}
              action="positive"
            >
              <ButtonIcon as={Check} className="mr-1" />
              <ButtonText>Mark Complete</ButtonText>
            </Button>
          </VStack>
        </VStack>
      ) : null}
    </Card>
  );
}
