import { HStack } from "@/components/ui/hstack";
import { Text } from "@/components/ui/text";
import { Pressable } from "@/components/ui/pressable";

interface FilterOption<K extends string = string> {
  key: K;
  label: string;
}

interface FilterPillBarProps<K extends string = string> {
  filters: FilterOption<K>[];
  activeFilter: K;
  onFilterChange: (key: K) => void;
}

export function FilterPillBar<K extends string = string>({
  filters,
  activeFilter,
  onFilterChange,
}: FilterPillBarProps<K>) {
  return (
    <HStack className="gap-2">
      {filters.map(({ key, label }) => (
        <Pressable
          key={key}
          onPress={() => onFilterChange(key)}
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
  );
}
