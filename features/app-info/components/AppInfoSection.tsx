import { Box } from "@/components/ui/box";
import { Button, ButtonSpinner, ButtonText } from "@/components/ui/button";
import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { format } from "date-fns";
import * as Application from "expo-application";
import * as Updates from "expo-updates";
import { Info } from "lucide-react-native";
import { useState } from "react";

type CheckStatus =
  | "idle"
  | "checking"
  | "downloading"
  | "upToDate"
  | "error";

const appVersion = Application.nativeApplicationVersion ?? "unknown";
const buildVersion = Application.nativeBuildVersion ?? "?";

function shortId(id: string | null): string {
  return id ? id.slice(0, 8) : "unknown";
}

/**
 * Describes which JS bundle is currently running: the one embedded in the
 * binary, a downloaded OTA update, or "disabled" when updates aren't active
 * (dev client / Expo Go), where the expo-updates runtime values are unset.
 */
function UpdateLine() {
  if (!Updates.isEnabled) {
    return (
      <Text className="text-xs text-typography-500">Updates: disabled (dev)</Text>
    );
  }

  if (Updates.isEmbeddedLaunch) {
    return <Text className="text-xs text-typography-500">Update: embedded</Text>;
  }

  const created = Updates.createdAt
    ? format(Updates.createdAt, "MMM d, HH:mm")
    : "unknown";

  return (
    <VStack>
      <Text className="text-xs text-typography-500">
        Update: {shortId(Updates.updateId)} · {created}
      </Text>
      {Updates.channel ? (
        <Text className="text-xs text-typography-500">
          Channel: {Updates.channel}
        </Text>
      ) : null}
    </VStack>
  );
}

export function AppInfoSection() {
  const [status, setStatus] = useState<CheckStatus>("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const checkForUpdates = async () => {
    setErrorMessage("");
    try {
      setStatus("checking");
      const result = await Updates.checkForUpdateAsync();
      if (!result.isAvailable) {
        setStatus("upToDate");
        setTimeout(() => setStatus("idle"), 2500);
        return;
      }
      setStatus("downloading");
      await Updates.fetchUpdateAsync();
      // Reloads the app into the freshly downloaded bundle — the update line
      // (id + timestamp) changes on relaunch, which is the confirmation.
      await Updates.reloadAsync();
    } catch (error) {
      setStatus("error");
      setErrorMessage(error instanceof Error ? error.message : String(error));
    }
  };

  const isBusy = status === "checking" || status === "downloading";

  const buttonLabel = {
    idle: "Check for updates",
    checking: "Checking…",
    downloading: "Downloading…",
    upToDate: "Up to date",
    error: "Try again",
  }[status];

  return (
    <VStack space="sm">
      <Text className="text-typography-500">App Info</Text>
      <VStack
        space="md"
        className="rounded-2xl border border-outline-100 bg-background-0 p-4"
      >
        <HStack space="md" className="items-center">
          <Box className="h-9 w-9 items-center justify-center rounded-xl bg-emerald-50">
            <Info size={18} color="#059669" />
          </Box>
          <VStack>
            <Text className="font-jakarta-semibold text-base text-typography-900">
              v{appVersion} ({buildVersion})
            </Text>
            <UpdateLine />
          </VStack>
        </HStack>

        {Updates.isEnabled ? (
          <VStack space="xs">
            <Button
              action="secondary"
              variant="outline"
              onPress={checkForUpdates}
              isDisabled={isBusy}
            >
              {isBusy ? <ButtonSpinner /> : null}
              <ButtonText>{buttonLabel}</ButtonText>
            </Button>
            {status === "error" ? (
              <Text className="text-xs text-error-600">{errorMessage}</Text>
            ) : null}
          </VStack>
        ) : null}
      </VStack>
    </VStack>
  );
}
