import { useEffect, useState } from "react";
import { MissionTask } from "@/features/tasks/components/MissionTask";
import { Text } from "@/components/ui/text";
import { useActiveTask } from "@/features/tasks/hooks/useActiveTask";
import { useSession } from "@/features/tasks/hooks/useSession";
import { useSync } from "@/features/tasks/hooks/useSync";
import { Switch } from "@/components/ui/switch";
import { HStack } from "@/components/ui/hstack";
import { ScrollViewScreenWrapper } from "@/components/ui/wrapper/ScreenWrapper";
import { VStack } from "@/components/ui/vstack";
import { Redirect } from "expo-router";
import { useSortedIncompleteTasks } from "@/store/hooks/queries/useTasks";
import { getNextTaskId } from "@/features/tasks/utils/getNextTaskId";
import { refetchTasks } from "@/features/tasks/utils/refetchTasks";

export default function CurrentTask() {
  const [deferOffset, setDeferOffset] = useState(0);
  const [todayOnly, setTodayOnly] = useState(true);
  const sortedIncompleteTaskIds = useSortedIncompleteTasks();
  const { activeTaskId, setActiveTask } = useActiveTask();
  const { activeSessionId } = useSession();
  const { isSyncing, sync } = useSync();

  function initializeActiveMission(offset: number = deferOffset) {
    if (!sortedIncompleteTaskIds?.length || (activeTaskId && activeSessionId)) {
      return;
    }
    const nextActiveTaskId = getNextTaskId(sortedIncompleteTaskIds, offset);
    if (nextActiveTaskId) setActiveTask(nextActiveTaskId);
  }

  function handleDefer() {
    if (!activeTaskId) return;
    const newOffset = deferOffset + 1;
    setDeferOffset(newOffset);
    initializeActiveMission(newOffset);
  }

  useEffect(() => {
    if (activeTaskId && sortedIncompleteTaskIds.includes(activeTaskId)) return;
    initializeActiveMission();
  }, [sortedIncompleteTaskIds, todayOnly, activeTaskId]);

  const handleRefetchTasks = () =>
    refetchTasks(sync, initializeActiveMission);

  if (activeTaskId && activeSessionId) {
    return <Redirect href="./current-task/timer" />;
  }

  return (
    <ScrollViewScreenWrapper
      refreshControlProps={{
        refreshing: isSyncing,
        onRefresh: handleRefetchTasks,
      }}
    >
      <VStack className="flex flex-1 justify-center">
        <MissionTask id={activeTaskId} onDefer={handleDefer} />
      </VStack>
      <HStack className="flex-0 align-center gap-2 justify-end items-center py-3">
        <Text className="font-semibold">Today Only</Text>
        <Switch value={todayOnly} onToggle={setTodayOnly} />
      </HStack>
    </ScrollViewScreenWrapper>
  );
}
