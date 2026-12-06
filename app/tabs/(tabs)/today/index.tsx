import { useEffect, useState } from "react";
import { View } from "react-native";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { ScreenWrapper } from "@/components/ui/wrapper/ScreenWrapper";
import { FlashList } from "@shopify/flash-list";
import { Redirect } from "expo-router";
import { useActiveTask } from "@/features/tasks/hooks/useActiveTask";
import { useSession } from "@/features/tasks/hooks/useSession";
import { useSync } from "@/features/tasks/hooks/useSync";
import { useTodayMetrics, useFilteredIncompleteTasks } from "@/store/hooks/queries/useDashboard";
import { refetchTasks } from "@/features/tasks/utils/refetchTasks";
import { TodayMetricCard } from "@/features/tasks/components/TodayMetricCard";
import { FilterPillBar } from "@/features/tasks/components/FilterPillBar";
import { TaskListItem } from "@/features/tasks/components/TaskListItem";
import { CompletedTodaySection } from "@/features/tasks/components/CompletedTodaySection";

type DateFilter = "today" | "3days" | "1week" | "all";

const FILTERS: { key: DateFilter; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "3days", label: "Next 3 Days" },
  { key: "1week", label: "1 Week" },
  { key: "all", label: "All" },
];

export default function TodayScreen() {
  const { activeTaskId } = useActiveTask();
  const { activeSessionId } = useSession();
  const { isSyncing, sync } = useSync();
  const metrics = useTodayMetrics();

  const [activeFilter, setActiveFilter] = useState<DateFilter>("today");
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  const taskIds = useFilteredIncompleteTasks(activeFilter);
  const firstTaskId = taskIds[0];

  const handleRefresh = () => refetchTasks(sync);

  const handleToggleExpand = (id: string) => {
    setExpandedTaskId((prev) => (prev === id ? null : id));
  };

  useEffect(() => {
    setExpandedTaskId(firstTaskId);
  }, [firstTaskId]);

  if (activeTaskId && activeSessionId) {
    return <Redirect href="./current-task/timer" />;
  }

  const title = activeFilter === "all" ? "All Tasks" : "Up Next & Ready";

  return (
    <ScreenWrapper>
      <VStack className="flex-1 gap-3">
        {activeFilter === "today" && <TodayMetricCard metrics={metrics} />}

        <FilterPillBar
          filters={FILTERS}
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
        />

        <Text className="text-lg font-bold">{title}</Text>

        <FlashList
          data={taskIds}
          renderItem={({ item }) => (
            <TaskListItem
              id={item}
              isExpanded={expandedTaskId === item}
              onToggleExpand={() => handleToggleExpand(item)}
            />
          )}
          ItemSeparatorComponent={() => <View className="h-2" />}
          estimatedItemSize={80}
          keyExtractor={(item) => item}
          refreshing={isSyncing}
          onRefresh={handleRefresh}
          ListFooterComponent={
            activeFilter === "today" ? <CompletedTodaySection /> : null
          }
          ListEmptyComponent={
            <Text className="text-center text-typography-400 py-8">
              No tasks
            </Text>
          }
          contentContainerStyle={{ paddingBottom: 24 }}
        />
      </VStack>
    </ScreenWrapper>
  );
}
