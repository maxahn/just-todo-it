import { useActiveTask } from "@/features/tasks/hooks/useActiveTask";
import TaskTimer from "@/features/tasks/components/TaskTimer";
import { ScreenWrapper } from "@/components/ui/wrapper/ScreenWrapper";
import { VStack } from "@/components/ui/vstack";

export default function Timer() {
  const { activeTaskId } = useActiveTask();

  return (
    <ScreenWrapper>
      <VStack className="flex flex-1 justify-center">
        <TaskTimer id={activeTaskId} />
      </VStack>
    </ScreenWrapper>
  );
}
