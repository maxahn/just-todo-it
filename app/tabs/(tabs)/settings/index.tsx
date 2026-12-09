import { Box } from "@/components/ui/box";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { ScrollViewScreenWrapper } from "@/components/ui/wrapper/ScreenWrapper";
import { AppInfoSection } from "@/features/app-info/components/AppInfoSection";
import { AuthTokenForm } from "@/features/authentication/components/AuthTokenForm";
import { getAuthToken } from "@/features/authentication/util/getAuthToken";
import { useRouter } from "expo-router";
import { ChevronRight, Database, LayoutGrid } from "lucide-react-native";
import { useEffect, useState } from "react";

export default function Settings() {
  const router = useRouter();
  const [apiKey, setApiKey] = useState("");

  const loadApiKey = async () => {
    const key = await getAuthToken();
    setApiKey(key || "");
  };

  useEffect(() => {
    loadApiKey();
  }, []);

  return (
    <ScrollViewScreenWrapper>
      <VStack space="xl" className="py-2">
        <Heading size="xl">Settings</Heading>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/tabs/(tabs)/settings/components")}
          className="rounded-2xl border border-outline-100 bg-background-0 p-4"
        >
          <HStack className="items-center justify-between">
            <HStack space="md" className="items-center">
              <Box className="h-9 w-9 items-center justify-center rounded-xl bg-indigo-50">
                <LayoutGrid size={18} color="#4f46e5" />
              </Box>
              <VStack>
                <Text className="font-jakarta-semibold text-base text-typography-900">
                  Component Library
                </Text>
                <Text className="text-xs text-typography-500">
                  Browse the TempoDo design system
                </Text>
              </VStack>
            </HStack>
            <ChevronRight size={20} color="#94a3b8" />
          </HStack>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/tabs/(tabs)/settings/database")}
          className="rounded-2xl border border-outline-100 bg-background-0 p-4"
        >
          <HStack className="items-center justify-between">
            <HStack space="md" className="items-center">
              <Box className="h-9 w-9 items-center justify-center rounded-xl bg-amber-50">
                <Database size={18} color="#d97706" />
              </Box>
              <VStack>
                <Text className="font-jakarta-semibold text-base text-typography-900">
                  Database Inspector
                </Text>
                <Text className="text-xs text-typography-500">
                  View raw store contents
                </Text>
              </VStack>
            </HStack>
            <ChevronRight size={20} color="#94a3b8" />
          </HStack>
        </Pressable>

        <VStack space="sm">
          <Text className="text-typography-500">Todoist API Key</Text>
          <Box className="min-h-[220px]">
            <AuthTokenForm value={apiKey} onChangeText={setApiKey} />
          </Box>
        </VStack>

        <AppInfoSection />
      </VStack>
    </ScrollViewScreenWrapper>
  );
}
