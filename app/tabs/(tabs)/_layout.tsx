import React from "react";
import FontAwesome6 from "@expo/vector-icons/FontAwesome6";
import { Tabs } from "expo-router";
import type { ColorValue } from "react-native";
import { AppHeader } from "@/components/AppHeader";

function TabBarIcon({
  color,
  ...props
}: {
  name: React.ComponentProps<typeof FontAwesome6>["name"];
  color: ColorValue;
}) {
  // React Navigation types `color` as RN's ColorValue (string | number |
  // OpaqueColorValue | null); FontAwesome only accepts string | OpaqueColorValue,
  // so drop the number/null cases it can't handle.
  const iconColor =
    color == null || typeof color === "number" ? undefined : color;
  return (
    <FontAwesome6
      size={18}
      style={{ marginBottom: -3 }}
      color={iconColor}
      {...props}
    />
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        header: () => <AppHeader />,
      }}
    >
      <Tabs.Screen
        name="today"
        options={{
          title: "Today",
          tabBarIcon: ({ color }) => (
            <TabBarIcon name="list-check" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: "Tasks",
          tabBarIcon: ({ color }) => (
            <TabBarIcon name="list-check" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="current-task"
        options={{
          title: "Current Task",
          tabBarIcon: ({ color }) => (
            <TabBarIcon name="bullseye" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="summary/index"
        options={{
          title: "Summary",
          tabBarIcon: ({ color }) => (
            <TabBarIcon name="chart-simple" color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="settings"
        options={{
          title: "Settings",
          tabBarIcon: ({ color }) => <TabBarIcon name="gear" color={color} />,
        }}
      />
    </Tabs>
  );
}
