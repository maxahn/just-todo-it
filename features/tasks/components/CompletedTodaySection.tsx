import { Card } from "@/components/ui/card";
import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import { Button, ButtonIcon } from "@/components/ui/button";
import { TASK_TABLE_ID } from "@/store";
import { useRow } from "tinybase/ui-react";
import { useCompletedTodayTasks, useTaskTimeSpent } from "@/store/hooks/queries/useDashboard";
import { useSession } from "../hooks/useSession";
import { formatDurationSeconds } from "../utils/formatDuration";
import { Check, Undo2 } from "lucide-react-native";
import type { Task } from "../types";

function CompletedTaskRow({ id }: { id: string }) {
  const task = useRow(TASK_TABLE_ID, id) as Task;
  const timeSpentSeconds = useTaskTimeSpent(id);
  const { reopen, isReopening } = useSession();

  const handleUndo = async () => {
    try {
      await reopen(id);
    } catch (error) {
      console.log({ error });
    }
  };

  return (
    <Card className="p-3">
      <HStack className="items-center gap-3">
        <Check size={16} color="#059669" />
        <Text className="flex-1 text-typography-500 line-through" numberOfLines={1}>
          {task.content}
        </Text>
        {timeSpentSeconds > 0 ? (
          <Text className="text-sm text-typography-400">
            {formatDurationSeconds(timeSpentSeconds)}
          </Text>
        ) : null}
        <Button
          variant="link"
          action="secondary"
          onPress={handleUndo}
          isDisabled={isReopening}
          accessibilityLabel="Undo completion"
        >
          <ButtonIcon as={Undo2} />
        </Button>
      </HStack>
    </Card>
  );
}

export function CompletedTodaySection() {
  const completedTaskIds = useCompletedTodayTasks();

  return (
    <VStack className="gap-3">
      <Text className="text-lg font-bold">Completed Today</Text>

      {completedTaskIds.length === 0 ? (
        <Text className="text-center text-typography-400 py-6">
          Nothing completed yet — get started!
        </Text>
      ) : (
        <VStack className="gap-1.5">
          {completedTaskIds.map((id) => (
            <CompletedTaskRow key={id} id={id} />
          ))}
        </VStack>
      )}
    </VStack>
  );
}
