import { useEffect, useState } from "react";
import { VStack } from "@/components/ui/vstack";
import { Text } from "@/components/ui/text";
import { useFilteredIncompleteTasks } from "@/store/hooks/queries/useDashboard";
import { TaskListItem } from "./TaskListItem";
import { FilterPillBar } from "./FilterPillBar";

type DateFilter = "today" | "3days" | "1week" | "all";

const FILTERS: { key: DateFilter; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "3days", label: "Next 3 Days" },
  { key: "1week", label: "1 Week" },
  { key: "all", label: "All" },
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

      <FilterPillBar
        filters={FILTERS}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
      />

      {taskIds.length === 0 ? (
        <Text className="text-center text-typography-400 py-8">
          {activeFilter === "all"
            ? "No tasks"
            : activeFilter === "today"
              ? "No tasks due today"
              : `No tasks due in the next ${activeFilter === "3days" ? "3 days" : "week"}`}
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
