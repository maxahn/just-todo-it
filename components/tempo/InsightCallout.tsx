import { Box } from "@/components/ui/box";
import { HStack } from "@/components/ui/hstack";
import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { Zap } from "lucide-react-native";

interface InsightCalloutProps {
  /** Small uppercase label above the message. */
  eyebrow: string;
  message: string;
  /** Optional secondary tip line. */
  tip?: string;
  applyLabel?: string;
  dismissLabel?: string;
  onApply?: () => void;
  onDismiss?: () => void;
  className?: string;
}

export function InsightCallout({
  eyebrow,
  message,
  tip,
  applyLabel = "Auto-apply Tomorrow",
  dismissLabel = "Dismiss",
  onApply,
  onDismiss,
  className = "",
}: InsightCalloutProps) {
  return (
    <VStack
      space="md"
      className={`rounded-3xl border border-indigo-100 bg-indigo-50/70 p-4 ${className}`}
    >
      <HStack space="md" className="items-start">
        <Box className="h-8 w-8 items-center justify-center rounded-xl bg-indigo-600">
          <Zap size={16} color="#ffffff" />
        </Box>
        <VStack className="flex-1">
          <Text className="font-jakarta-semibold text-[10px] uppercase tracking-wider text-indigo-700">
            {eyebrow}
          </Text>
          <Text className="mt-0.5 font-jakarta-semibold text-xs leading-snug text-slate-900">
            {message}
          </Text>
        </VStack>
      </HStack>

      {tip ? (
        <HStack
          space="sm"
          className="items-center rounded-2xl border border-indigo-100 bg-white/80 p-3"
        >
          <Text className="text-xs">✨</Text>
          <Text className="flex-1 font-inter text-xs text-slate-600">{tip}</Text>
        </HStack>
      ) : null}

      <HStack space="sm" className="items-center">
        <Pressable
          accessibilityRole="button"
          onPress={onApply}
          className="flex-1 items-center rounded-xl bg-indigo-600 py-2.5"
        >
          <Text className="font-jakarta-semibold text-xs text-white">
            {applyLabel}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onDismiss}
          className="rounded-xl px-4 py-2.5"
        >
          <Text className="font-jakarta-semibold text-xs text-slate-600">
            {dismissLabel}
          </Text>
        </Pressable>
      </HStack>
    </VStack>
  );
}
