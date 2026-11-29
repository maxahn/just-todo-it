import { HStack } from "@/components/ui/hstack";
import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";

interface DurationStepperProps {
  /** Minute options to display, e.g. [15, 25, 45, 60]. */
  options?: number[];
  /** Currently selected minute value. */
  value: number;
  onChange: (minutes: number) => void;
  className?: string;
}

export function DurationStepper({
  options = [15, 25, 45, 60],
  value,
  onChange,
  className = "",
}: DurationStepperProps) {
  return (
    <HStack space="sm" className={`items-center ${className}`}>
      {options.map((mins) => {
        const selected = mins === value;
        return (
          <Pressable
            key={mins}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(mins)}
            className={`flex-1 items-center rounded-xl py-2 ${
              selected ? "bg-indigo-600" : "bg-slate-100"
            }`}
          >
            <Text
              className={`font-jetbrains text-xs ${
                selected ? "text-white" : "text-slate-700"
              }`}
            >
              {mins}m
            </Text>
          </Pressable>
        );
      })}
    </HStack>
  );
}
