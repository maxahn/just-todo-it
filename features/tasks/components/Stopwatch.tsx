import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonIcon } from "@/components/ui/button";
import { PauseIcon, PlayIcon } from "lucide-react-native";
import { useEffect, useState } from "react";
import { secondsToFormattedTime } from "../utils/formatTime";

type StopwatchProps = {
  offset?: number;
  isPaused: boolean;
  onToggleIsPaused: () => void;
  estimatedSeconds?: number;
  hideControls?: boolean;
};

export default function Stopwatch({
  isPaused,
  onToggleIsPaused,
  estimatedSeconds,
  offset = 0,
  hideControls = false,
}: StopwatchProps) {
  // With an estimate we count DOWN from `estimatedSeconds + offset`;
  // without one we count UP from `0:00` (elapsed = `-offset`).
  const hasEstimate = estimatedSeconds !== undefined;
  const initialSeconds = hasEstimate ? estimatedSeconds + offset : -offset;

  const [secondsRemaining, setSecondsRemaining] = useState(initialSeconds);

  useEffect(() => {
    const countdownTimer = setInterval(() => {
      if (isPaused) return;
      setSecondsRemaining((prev) => (hasEstimate ? prev - 1 : prev + 1));
    }, 1000);
    return () => clearInterval(countdownTimer);
  }, [isPaused, hasEstimate]);

  // On Android, timer pauses when app goes to background
  // So this re-syncs when app is active again
  useEffect(() => {
    console.log({ estimatedSeconds, offset });
    setSecondsRemaining(initialSeconds);
  }, [initialSeconds]);

  return (
    <VStack className="flex justify-center gap-3">
      <VStack className="flex justify-center">
        <Text className="text-6xl font-bold text-center">
          {secondsRemaining < 0 ? "-" : ""}
          {secondsToFormattedTime(Math.abs(secondsRemaining))}
        </Text>
        {hasEstimate ? (
          <Text className="text-center">
            Estimated: {secondsToFormattedTime(estimatedSeconds)}
          </Text>
        ) : null}
      </VStack>
      <HStack className="flex justify-center">
        {!hideControls ? (
          <Button
            size="xl"
            className="rounded-full p-3.5"
            onPress={onToggleIsPaused}
          >
            <ButtonIcon as={isPaused ? PlayIcon : PauseIcon} />
          </Button>
        ) : null}
      </HStack>
    </VStack>
  );
}
