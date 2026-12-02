import { useEffect, useState } from "react";
import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import { Pressable } from "@/components/ui/pressable";
import { useFilteredIncompleteTasks } from "@/store/hooks/queries/useDashboard";
import { TaskListItem } from "./TaskListItem";

type DateFilter = "today" | "3days" | "1week";

const FILTERS: { key: DateFilter; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "3days", label: "Next 3 Days" },
  { key: "1week", label: "1 Week" },
];

export function UpNextSection() {
  const [activeFilter, setActiveFilter] = useState<DateFilter>("today");
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const taskIds = useFilteredIncompleteTasks(activeFilter);
  const firstTaskId = taskIds[0];

  const handleToggleExpand = (id: string) => {
    setExpandedTaskId((prev) => (prev === id ? null : id));
  };

  useEffect(() => {
    setExpandedTaskId(firstTaskId);
  }, [firstTaskId]);

  return (
    <VStack className="gap-3">
      <Text className="text-lg font-bold">Up Next & Ready</Text>

      <HStack className="gap-2">
        {FILTERS.map(({ key, label }) => (
          <Pressable
            key={key}
            onPress={() => setActiveFilter(key)}
            className={`rounded-full px-3 py-1.5 ${
              activeFilter === key ? "bg-primary-500" : "bg-background-200"
            }`}
          >
            <Text
              className={`text-sm font-semibold ${
                activeFilter === key
                  ? "text-typography-0"
                  : "text-typography-600"
              }`}
            >
              {label}
            </Text>
          </Pressable>
        ))}
      </HStack>

      {taskIds.length === 0 ? (
        <Text className="text-center text-typography-400 py-8">
          No tasks due{" "}
          {activeFilter === "today"
            ? "today"
            : `in the next ${activeFilter === "3days" ? "3 days" : "week"}`}
        </Text>
      ) : (
        <VStack className="gap-2">
          {taskIds.map((id) => (
            <TaskListItem
              key={id}
              id={id}
              isExpanded={expandedTaskId === id}
              onToggleExpand={() => handleToggleExpand(id)}
            />
          ))}
        </VStack>
      )}
    </VStack>
  );
}
