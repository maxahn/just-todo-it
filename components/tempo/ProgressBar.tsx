import { Box } from "@/components/ui/box";
import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";

interface ProgressBarProps {
  /** 0–100 progress of the actualized track. */
  progressPct: number;
  /** Caption shown on the left below the bar. */
  progressCaption?: string;
  /** Caption shown on the right below the bar. */
  targetLabel?: string;
  className?: string;
}

export function ProgressBar({
  progressPct,
  progressCaption,
  targetLabel,
  className = "",
}: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, progressPct));
  return (
    <VStack space="xs" className={className}>
      <Box className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <Box
          className="h-full rounded-full bg-indigo-600"
          style={{ width: `${pct}%` }}
        />
      </Box>
      {progressCaption || targetLabel ? (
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
      ) : null}
    </VStack>
  );
}
