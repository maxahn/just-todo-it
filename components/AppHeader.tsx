import { HStack } from "@/components/ui/hstack";
import { Heading } from "@/components/ui/heading";
import { Badge, BadgeText } from "@/components/ui/badge";
import { Box } from "@/components/ui/box";
import { UserCircle } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColorScheme } from "@/components/useColorScheme";

// TODO: Replace with useCompletedTaskCount hook after hooks/queries refactor
const PLACEHOLDER_COMPLETED_COUNT = 0;

export function AppHeader() {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();

  return (
    <Box
      className="bg-background-0 border-b border-outline-100"
      style={{ paddingTop: insets.top }}
    >
      <HStack className="items-center justify-between px-4 py-3">
        <Heading size="lg" className="font-jakarta-semibold">
          Task Focus
        </Heading>

        <Badge action="success" variant="solid" size="sm" className="rounded-full">
          <BadgeText>{PLACEHOLDER_COMPLETED_COUNT} done</BadgeText>
        </Badge>

        <UserCircle
          size={28}
          color={colorScheme === "dark" ? "#e2e8f0" : "#475569"}
          strokeWidth={1.5}
        />
      </HStack>
    </Box>
  );
}
