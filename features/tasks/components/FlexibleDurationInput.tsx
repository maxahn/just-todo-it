import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import { Button, ButtonIcon } from "@/components/ui/button";
import { Plus, Minus } from "lucide-react-native";
import { DurationStepper } from "@/components/tempo";
import { formatDurationMinutes } from "../utils/formatDuration";

interface FlexibleDurationInputProps {
  /** Current value in minutes. */
  value: number;
  onChange: (minutes: number) => void;
  /** Preset options for the stepper. */
  options?: number[];
  /** Nudge increment for the ±buttons. */
  step?: number;
  /** Lower bound for the value. */
  min?: number;
  /** Optional upper bound for the value. */
  max?: number;
  className?: string;
}

export function FlexibleDurationInput({
  value,
  onChange,
  options,
  step = 5,
  min = 5,
  max,
  className = "",
}: FlexibleDurationInputProps) {
  const nudge = (delta: number) => {
    const next = Math.max(min, value + delta);
    onChange(max != null ? Math.min(max, next) : next);
  };

  return (
    <VStack className={`gap-2 ${className}`}>
      <DurationStepper options={options} value={value} onChange={onChange} />

      <HStack className="items-center justify-center gap-2">
        <Button
          className="rounded-full h-8 w-8"
          onPress={() => nudge(-step)}
          action="secondary"
          variant="outline"
          size="sm"
          isDisabled={value <= min}
        >
          <ButtonIcon as={Minus} />
        </Button>
        <Text className="font-bold w-16 text-center">
          {formatDurationMinutes(value)}
        </Text>
        <Button
          className="rounded-full h-8 w-8"
          onPress={() => nudge(step)}
          action="secondary"
          variant="outline"
          size="sm"
          isDisabled={max != null && value >= max}
        >
          <ButtonIcon as={Plus} />
        </Button>
      </HStack>
    </VStack>
  );
}
