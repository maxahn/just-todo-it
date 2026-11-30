import { Box } from "@/components/ui/box";
import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

export interface VariancePoint {
  /** Short label under the bar, e.g. "S1". */
  label: string;
  /** Delta vs estimate in minutes. Positive = overran, negative/zero = on/under. */
  deltaMin: number;
}

interface VarianceChartProps {
  data: VariancePoint[];
  /** Max pixel height of the tallest bar. */
  maxBarHeight?: number;
  className?: string;
}

function formatDelta(min: number) {
  if (min === 0) return "0m";
  return `${min > 0 ? "+" : ""}${min}m`;
}

export function VarianceChart({
  data,
  maxBarHeight = 72,
  className = "",
}: VarianceChartProps) {
  const maxAbs = Math.max(1, ...data.map((d) => Math.abs(d.deltaMin)));

  return (
    <HStack space="sm" className={`items-end ${className}`}>
      {data.map((point) => {
        const height = Math.max(
          6,
          (Math.abs(point.deltaMin) / maxAbs) * maxBarHeight,
        );
        const over = point.deltaMin > 0;
        return (
          <VStack key={point.label} className="flex-1 items-center justify-end">
            <Text className="mb-1 font-jetbrains text-[9px] text-slate-400">
              {formatDelta(point.deltaMin)}
            </Text>
            <Box
              style={{ height }}
              className={`w-full rounded-t-md ${over ? "bg-rose-500" : "bg-emerald-500"}`}
            />
            <Text className="mt-1 font-jetbrains text-[9px] text-slate-500">
              {point.label}
            </Text>
          </VStack>
        );
      })}
    </HStack>
  );
}
