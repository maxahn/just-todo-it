import { Box } from "@/components/ui/box";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { secondsToFormattedTime } from "@/features/tasks/utils/formatTime";
import Svg, { Circle } from "react-native-svg";

interface TimerDialProps {
  elapsedMs: number;
  targetMs: number;
  /** Diameter in px. */
  size?: number;
  /** Small uppercase caption above the dial. */
  label?: string;
  className?: string;
}

const STROKE = 6;
const TRACK = "#e2e8f0"; // slate-200
const BASELINE = "#059669"; // emerald-600
const OVERRUN = "#e11d48"; // rose-600

export function TimerDial({
  elapsedMs,
  targetMs,
  size = 112,
  label,
  className = "",
}: TimerDialProps) {
  const radius = 50 - STROKE; // viewBox is 0..100
  const circumference = 2 * Math.PI * radius;

  const fraction = targetMs > 0 ? elapsedMs / targetMs : 0;
  const isOvertime = fraction > 1;

  const baselineLen = Math.min(fraction, 1) * circumference;
  const overrunLen = isOvertime
    ? Math.min(fraction - 1, 1) * circumference
    : 0;

  const elapsedSec = Math.round(elapsedMs / 1000);
  const overtimeSec = Math.round((elapsedMs - targetMs) / 1000);
  const targetMin = Math.round(targetMs / 60000);

  return (
    <VStack className={`items-center ${className}`}>
      {label ? (
        <Text className="mb-2 font-jakarta-semibold text-[10px] uppercase tracking-wider text-slate-400">
          {label}
        </Text>
      ) : null}
      <Box style={{ width: size, height: size }} className="relative">
        <Svg
          width={size}
          height={size}
          viewBox="0 0 100 100"
          style={{ transform: [{ rotate: "-90deg" }] }}
        >
          <Circle
            cx="50"
            cy="50"
            r={radius}
            stroke={TRACK}
            strokeWidth={STROKE}
            fill="transparent"
          />
          {baselineLen > 0 ? (
            <Circle
              cx="50"
              cy="50"
              r={radius}
              stroke={BASELINE}
              strokeWidth={STROKE}
              fill="transparent"
              strokeDasharray={`${baselineLen} ${circumference}`}
              strokeLinecap="round"
            />
          ) : null}
          {overrunLen > 0 ? (
            <Circle
              cx="50"
              cy="50"
              r={radius}
              stroke={OVERRUN}
              strokeWidth={STROKE}
              fill="transparent"
              strokeDasharray={`${overrunLen} ${circumference}`}
              strokeLinecap="round"
            />
          ) : null}
        </Svg>
        <Box className="absolute inset-0 items-center justify-center">
          <VStack className="items-center">
            <Text
              className={`font-jetbrains-bold text-sm ${
                isOvertime ? "text-rose-600" : "text-slate-900"
              }`}
            >
              {isOvertime
                ? `+${secondsToFormattedTime(overtimeSec)}`
                : secondsToFormattedTime(elapsedSec)}
            </Text>
            <Text
              className={`text-[9px] ${isOvertime ? "text-rose-400" : "text-slate-400"}`}
            >
              {isOvertime ? "overtime" : `of ${targetMin}m`}
            </Text>
          </VStack>
        </Box>
      </Box>
    </VStack>
  );
}
