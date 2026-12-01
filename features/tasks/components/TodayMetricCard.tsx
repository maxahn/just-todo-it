import { Box } from "@/components/ui/box";
import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import { Card } from "@/components/ui/card";
import { CalendarDays, Clock, ListChecks, Timer } from "lucide-react-native";
import {
  useCompletedTodayTasks,
  type TodayMetrics,
} from "@/store/hooks/queries/useDashboard";
import {
  formatDurationMinutes,
  formatDurationSeconds,
} from "../utils/formatDuration";
import type { LucideIcon } from "lucide-react-native";
import { ProgressBar } from "@/components/tempo";

interface MetricCellProps {
  icon: LucideIcon;
  iconColor: string;
  iconBg: string;
  label: string;
  value: string;
  subtext?: string;
}

function MetricCell({
  icon: Icon,
  iconColor,
  iconBg,
  label,
  value,
  subtext,
}: MetricCellProps) {
  return (
    <VStack className="flex-1 gap-1 rounded-2xl  bg-indigo-50 p-4">
      <HStack className="items-center justify-between gap-1.5">
        <Text className="text-md font-bold text-typography-700">{label}</Text>
        <Box
          className={`h-5 w-5 items-center justify-center rounded-full ${iconBg}`}
        >
          <Icon size={12} color={iconColor} />
        </Box>
      </HStack>
      <Text className="text-3xl font-bold">{value}</Text>
      {subtext && <Text className="text-sm">{subtext}</Text>}
    </VStack>
  );
}

interface TodayMetricCardProps {
  metrics: TodayMetrics;
}

export function TodayMetricCard({ metrics }: TodayMetricCardProps) {
  const completedTaskIds = useCompletedTodayTasks();
  const numberOfCompletedTasks = completedTaskIds.length;
  const {
    tasksDueToday,
    tasksWithEstimates,
    totalEstimatedMinutes,
    totalRecordedSeconds,
  } = metrics;

  const tasksPlannedSubtext =
    tasksDueToday !== tasksWithEstimates
      ? `${tasksWithEstimates} / ${tasksDueToday} tasks planned`
      : `${tasksWithEstimates} tasks planned`;

  const formattedEstimatedTime = formatDurationMinutes(totalEstimatedMinutes);
  const formattedSpentTime = formatDurationMinutes(totalRecordedSeconds);

  const pctProgress =
    totalRecordedSeconds / (Math.max(totalEstimatedMinutes, 1) * 60);

  return (
    <Card className="rounded-2xl p-4 gap-2" variant="filled">
      <Text className="text-2xl font-bold mb-1">Today</Text>
      <VStack className="gap-2">
        <HStack className="gap-2">
          <MetricCell
            icon={CalendarDays}
            iconColor="#4f46e5"
            iconBg="bg-indigo-50"
            label="Estimated Time"
            value={formattedEstimatedTime}
            subtext={tasksPlannedSubtext}
          />
          <MetricCell
            icon={ListChecks}
            iconColor="#059669"
            iconBg="bg-emerald-50"
            label="Actual Spent"
            value={formattedSpentTime}
            subtext={`${numberOfCompletedTasks} tasks completed`}
          />
        </HStack>
        {totalEstimatedMinutes > 0 ? (
          <ProgressBar
            progressPct={totalRecordedSeconds}
            targetLabel={`Target window: `}
          />
        ) : null}
      </VStack>
    </Card>
  );
}
