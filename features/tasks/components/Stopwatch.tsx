import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonIcon } from "@/components/ui/button";
import { PauseIcon, PlayIcon } from "lucide-react-native";
import { useEffect, useState } from "react";
import { secondsToFormattedTime } from "../utils/formatTime";
import { TimerDial } from "@/components/tempo";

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
  const [elapsedSeconds, setElapsedSeconds] = useState(offset);

  useEffect(() => {
    setElapsedSeconds(offset);
  }, [offset]);

  useEffect(() => {
    const countdownTimer = setInterval(() => {
      if (isPaused) return;
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(countdownTimer);
  }, [isPaused]);

  return (
    <VStack className="flex justify-center gap-3">
      <VStack className="flex justify-center">
        {!estimatedSeconds ? (
          <Text className="text-6xl font-bold text-center">
            {secondsToFormattedTime(elapsedSeconds)}
          </Text>
        ) : (
          <TimerDial
            elapsedMs={elapsedSeconds * 1000}
            targetMs={estimatedSeconds * 1000}
          />
        )}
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
