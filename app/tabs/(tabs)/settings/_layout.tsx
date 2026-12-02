import { Stack } from "expo-router";

export default function Layout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="components" options={{ headerShown: false }} />
      <Stack.Screen name="database" options={{ headerShown: false }} />
    </Stack>
  );
}
