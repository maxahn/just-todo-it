import { Card, ICardProps } from "@/components/ui/card";
import { Task, TaskExtra } from "../types";
import { Button, ButtonIcon } from "@/components/ui/button";
import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import { getPriorityBorderClass } from "../utils/getPriorityColor";
import { PlayIcon } from "lucide-react-native";
import { getHumanReadableDate } from "@/util/date/parseFromDate";
import { useRow } from "tinybase/ui-react";
import { TASK_EXTRA_TABLE_ID, TASK_TABLE_ID } from "@/store";

interface TaskCardProps extends ICardProps {
  id: string;
  onPressAction?: (task: Task) => void;
}

export function TaskCard({
  id,
  className,
  onPressAction,
  ...rest
}: TaskCardProps) {
  const task = useRow(TASK_TABLE_ID, id) as Task;
  const taskExtra = useRow(TASK_EXTRA_TABLE_ID, id) as TaskExtra;
  const priorityBorderClass = getPriorityBorderClass(task.priority);
  return (
    <Card
      key={id}
      className={`border-l-8 ${priorityBorderClass} ${className}`}
      {...rest}
    >
      <HStack className="flex justify-between">
        <VStack className="flex-1">
          <Text className=" text-2xl font-bold">{task.content}</Text>
          <Text>{task.dueDate ? getHumanReadableDate(task.dueDate) : ""}</Text>
          {taskExtra.estimatedDuration ? (
            <Text>Duration: {taskExtra.estimatedDuration}m</Text>
          ) : null}
        </VStack>
        {onPressAction ? (
          <VStack className="justify-center flex-0">
            <Button action="primary" onPress={() => onPressAction(task)}>
              <ButtonIcon
                as={PlayIcon}
                size="lg"
                className="text-typography-0"
              />
            </Button>
          </VStack>
        ) : null}
      </HStack>
    </Card>
  );
}
