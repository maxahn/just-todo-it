import { VStack } from "@/components/ui/vstack";
import { ScrollViewScreenWrapper } from "@/components/ui/wrapper/ScreenWrapper";
import { Redirect } from "expo-router";
import { useActiveTask } from "@/features/tasks/hooks/useActiveTask";
import { useSession } from "@/features/tasks/hooks/useSession";
import { useSync } from "@/features/tasks/hooks/useSync";
import { useTodayMetrics } from "@/store/hooks/queries/useDashboard";
import { refetchTasks } from "@/features/tasks/utils/refetchTasks";
import { TodayMetricCard } from "@/features/tasks/components/TodayMetricCard";
import { UpNextSection } from "@/features/tasks/components/UpNextSection";
import { CompletedTodaySection } from "@/features/tasks/components/CompletedTodaySection";

export default function TodayScreen() {
  const { activeTaskId } = useActiveTask();
  const { activeSessionId } = useSession();
  const { isSyncing, sync } = useSync();
  const metrics = useTodayMetrics();

  const handleRefresh = () => refetchTasks(sync);

  if (activeTaskId && activeSessionId) {
    return <Redirect href="./current-task/timer" />;
  }

  return (
    <ScrollViewScreenWrapper
      refreshControlProps={{
        refreshing: isSyncing,
        onRefresh: handleRefresh,
      }}
    >
      <VStack className="gap-5 pb-6">
        <TodayMetricCard metrics={metrics} />
        <UpNextSection />
        <CompletedTodaySection />
      </VStack>
    </ScrollViewScreenWrapper>
  );
}
