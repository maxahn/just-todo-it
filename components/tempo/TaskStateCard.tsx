import { Box } from "@/components/ui/box";
import { HStack } from "@/components/ui/hstack";
import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { secondsToFormattedTime } from "@/features/tasks/utils/formatTime";
import { StatusChip } from "./StatusChip";
import { Check } from "lucide-react-native";

interface TaskStateCardProps {
  title: string;
  plannedMin: number;
  spentMin: number;
  /** Compact single-row "spot on" presentation. */
  compact?: boolean;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

function minToClock(min: number) {
  return secondsToFormattedTime(Math.round(min * 60));
}

export function TaskStateCard({
  title,
  plannedMin,
  spentMin,
  compact = false,
  actionLabel = "Complete",
  onAction,
  className = "",
}: TaskStateCardProps) {
  const deltaMin = spentMin - plannedMin;
  const over = deltaMin > 0;
  const deltaClock = minToClock(Math.abs(deltaMin));

  if (compact) {
    return (
      <HStack
        className={`items-center justify-between rounded-2xl border border-slate-100 bg-white p-3.5 ${className}`}
      >
        <HStack space="sm" className="items-center">
          <Box className="h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20">
            <Check size={12} color="#059669" />
          </Box>
          <VStack>
            <Text className="font-jakarta-semibold text-xs text-slate-900">
              {title}
            </Text>
            <Text className="font-jetbrains text-[10px] text-slate-400">
              Exact estimate: {plannedMin}m
            </Text>
          </VStack>
        </HStack>
        <VStack className="items-end">
          <StatusChip tone="pacing" label="Spot on" icon={null} />
          <Text className="mt-0.5 font-jetbrains text-[9px] text-emerald-500">
            Δ {deltaClock}
          </Text>
        </VStack>
      </HStack>
    );
  }

  const total = Math.max(spentMin, plannedMin, 1);
  const baseFrac = Math.min(spentMin, plannedMin) / total;
  const overFrac = Math.max(spentMin - plannedMin, 0) / total;

  return (
    <VStack
      space="md"
      className={`rounded-3xl border border-slate-100 bg-white p-4 ${className}`}
    >
      <HStack className="items-start justify-between">
        <HStack space="sm" className="flex-1 items-start">
          <Box
            className={`mt-1.5 h-2.5 w-2.5 rounded-full ${over ? "bg-rose-500" : "bg-emerald-500"}`}
          />
          <VStack className="flex-1">
            <Text className="font-jakarta-semibold text-xs text-slate-900">
              {title}
            </Text>
            <Text className="mt-0.5 font-jetbrains text-[10px] text-slate-400">
              Planned {plannedMin}m • Spent {minToClock(spentMin)}
            </Text>
          </VStack>
        </HStack>
        <StatusChip
          tone={over ? "overrun" : "pacing"}
          mono
          icon={null}
          label={`${over ? "+" : "-"}${deltaClock}`}
        />
      </HStack>

      {/* Split progress bar: indigo baseline + rose overrun */}
      <VStack space="xs">
        <HStack className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
          <Box
            className="h-full bg-indigo-500"
            style={{ width: `${baseFrac * 100}%` }}
          />
          {overFrac > 0 ? (
            <Box
              className="h-full bg-rose-500"
              style={{ width: `${overFrac * 100}%` }}
            />
          ) : null}
        </HStack>
        <HStack className="justify-between">
          <Text className="font-jetbrains text-[10px] text-slate-400">
            Target {plannedMin}:00
          </Text>
          {over ? (
            <Text className="font-jetbrains text-[10px] font-bold text-rose-400">
              +{deltaClock} delta
            </Text>
          ) : null}
        </HStack>
      </VStack>

      {onAction ? (
        <HStack className="items-center justify-end">
          <Pressable
            accessibilityRole="button"
            onPress={onAction}
            className="rounded-xl bg-indigo-600 px-3 py-1.5"
          >
            <Text className="font-jakarta-semibold text-xs text-white">
              {actionLabel}
            </Text>
          </Pressable>
        </HStack>
      ) : null}
    </VStack>
  );
}
