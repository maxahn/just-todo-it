import { Card } from "@/components/ui/card";
import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import { Button, ButtonIcon, ButtonText } from "@/components/ui/button";
import { Play } from "lucide-react-native";
import { FlexibleDurationInput } from "./FlexibleDurationInput";

interface TaskEstimateCardProps {
  title: string;
  /** Current estimate in minutes. */
  estimateMinutes: number;
  onChangeEstimate: (minutes: number) => void;
  onStartTimer: () => void;
  /** Minute options for the stepper. */
  options?: number[];
  className?: string;
}

export function TaskEstimateCard({
  title,
  estimateMinutes,
  onChangeEstimate,
  onStartTimer,
  options,
  className = "",
}: TaskEstimateCardProps) {
  return (
    <Card className={`p-4 ${className}`}>
      <VStack className="gap-3">
        <Text className="text-base font-bold" numberOfLines={1}>
          {title}
        </Text>

        <VStack className="gap-1.5">
          <Text className="text-sm text-typography-500">Estimate</Text>
          <FlexibleDurationInput
            options={options}
            value={estimateMinutes}
            onChange={onChangeEstimate}
          />
        </VStack>

        <Button size="lg" className="flex-1" onPress={onStartTimer}>
          <ButtonIcon as={Play} className="text-typography-0 mr-1" />
          <ButtonText>Start Timer</ButtonText>
        </Button>
      </VStack>
    </Card>
  );
}
