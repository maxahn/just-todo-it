import { Box } from "@/components/ui/box";
import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { Clock } from "lucide-react-native";

export interface MetricWell {
  heading: string;
  value: string;
  sub: string;
  /** Tint the value emerald (e.g. "actual spent"). */
  positive?: boolean;
}

interface MetricCardProps {
  title: string;
  /** Pill on the right of the header, e.g. "1h 35m left". */
  badge?: string;
  wells: [MetricWell, MetricWell];
  /** 0–100 progress of the actualized track. */
  progressPct: number;
  progressCaption?: string;
  targetLabel?: string;
  className?: string;
}

export function MetricCard({
  title,
  badge,
  wells,
  progressPct,
  progressCaption,
  targetLabel,
  className = "",
}: MetricCardProps) {
  const pct = Math.max(0, Math.min(100, progressPct));
  return (
    <VStack
      space="md"
      className={`rounded-3xl border border-slate-100 bg-white p-5 ${className}`}
    >
      <HStack className="items-center justify-between">
        <HStack space="sm" className="items-center">
          <Box className="h-7 w-7 items-center justify-center rounded-full bg-indigo-50">
            <Clock size={16} color="#4f46e5" />
          </Box>
          <Text className="font-jakarta text-base text-slate-900">{title}</Text>
        </HStack>
        {badge ? (
          <Box className="rounded-full bg-slate-100 px-2.5 py-1">
            <Text className="font-jakarta-semibold text-xs text-slate-700">
              {badge}
            </Text>
          </Box>
        ) : null}
      </HStack>

      <HStack space="md">
        {wells.map((well) => (
          <VStack
            key={well.heading}
            className="flex-1 rounded-2xl border border-slate-100 bg-slate-50 p-3"
          >
            <Text className="font-inter-medium text-xs text-slate-500">
              {well.heading}
            </Text>
            <Text
              className={`mt-1 font-jetbrains-bold text-xl ${well.positive ? "text-emerald-600" : "text-slate-900"}`}
            >
              {well.value}
            </Text>
            <Text className="mt-0.5 text-[11px] text-slate-500">{well.sub}</Text>
          </VStack>
        ))}
      </HStack>

      <VStack space="xs">
        <Box className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <Box
            className="h-full rounded-full bg-indigo-600"
            style={{ width: `${pct}%` }}
          />
        </Box>
        <HStack className="justify-between">
          {progressCaption ? (
            <Text className="font-jetbrains text-[11px] text-emerald-700">
              {progressCaption}
            </Text>
          ) : (
            <Box />
          )}
          {targetLabel ? (
            <Text className="font-jetbrains text-[11px] text-slate-500">
              {targetLabel}
            </Text>
          ) : null}
        </HStack>
      </VStack>
    </VStack>
  );
}
