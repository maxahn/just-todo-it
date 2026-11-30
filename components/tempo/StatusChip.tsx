import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import {
  Check,
  Clock,
  TrendingUp,
  PlusCircle,
  Shield,
  LucideIcon,
} from "lucide-react-native";

export type StatusChipTone =
  | "pacing"
  | "overrun"
  | "buffer"
  | "neutral"
  | "baseline";

interface ToneSpec {
  container: string;
  text: string;
  iconColor: string;
  defaultIcon: LucideIcon;
}

const TONES: Record<StatusChipTone, ToneSpec> = {
  pacing: {
    container: "bg-emerald-50 border border-emerald-200",
    text: "text-emerald-700",
    iconColor: "#059669",
    defaultIcon: Check,
  },
  overrun: {
    container: "bg-rose-50 border border-rose-200",
    text: "text-rose-700",
    iconColor: "#e11d48",
    defaultIcon: Clock,
  },
  buffer: {
    container: "bg-amber-50 border border-amber-200",
    text: "text-amber-700",
    iconColor: "#d97706",
    defaultIcon: PlusCircle,
  },
  neutral: {
    container: "bg-indigo-50 border border-indigo-200",
    text: "text-indigo-700",
    iconColor: "#4f46e5",
    defaultIcon: TrendingUp,
  },
  baseline: {
    container: "bg-slate-100 border border-slate-200",
    text: "text-slate-700",
    iconColor: "#475569",
    defaultIcon: Shield,
  },
};

interface StatusChipProps {
  label: string;
  tone?: StatusChipTone;
  /** Override the tone's default leading icon. Pass null to hide the icon. */
  icon?: LucideIcon | null;
  /** Render the label in the mono (JetBrains) face — use for deltas like +07:45. */
  mono?: boolean;
  className?: string;
}

export function StatusChip({
  label,
  tone = "neutral",
  icon,
  mono = false,
  className = "",
}: StatusChipProps) {
  const spec = TONES[tone];
  const IconCmp = icon === null ? null : (icon ?? spec.defaultIcon);
  return (
    <HStack
      space="xs"
      className={`items-center self-start rounded-full px-2.5 py-1 ${spec.container} ${className}`}
    >
      {IconCmp ? <IconCmp size={13} color={spec.iconColor} /> : null}
      <Text
        className={`text-xs ${mono ? "font-jetbrains-bold" : "font-jakarta-semibold"} ${spec.text}`}
      >
        {label}
      </Text>
    </HStack>
  );
}
