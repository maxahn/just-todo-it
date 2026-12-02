import { Text } from "@/components/ui/text";
import { ScreenWrapper } from "@/components/ui/wrapper/ScreenWrapper";
import {
  SESSION_TABLE_ID,
  SUB_SESSION_TABLE_ID,
  TASK_EXTRA_TABLE_ID,
  TASK_TABLE_ID,
} from "@/store";
import { Box } from "@/components/ui/box";
import React, { useEffect, useMemo, useState } from "react";
import { FlatList, ScrollView, TouchableOpacity } from "react-native";
import {
  useStore,
  useSortedRowIds,
  useRow,
  useResultSortedRowIds,
  useResultRow,
  useQueries,
} from "tinybase/ui-react";
import { HStack } from "@/components/ui/hstack";
import { VStack } from "@/components/ui/vstack";
import { Heading } from "@/components/ui/heading";
import { Pressable } from "@/components/ui/pressable";
import { Input, InputField, InputSlot, InputIcon } from "@/components/ui/input";
import { Divider } from "@/components/ui/divider";
import { useActiveSessionsQuery } from "@/store/hooks/queries/useActiveSessionsQuery";
import { useRouter } from "expo-router";
import { ChevronLeft, Search, Trash2 } from "lucide-react-native";

const TABLES = [
  { id: TASK_TABLE_ID, label: "Tasks" },
  { id: SESSION_TABLE_ID, label: "Sessions" },
  { id: SUB_SESSION_TABLE_ID, label: "Sub Sessions" },
  { id: TASK_EXTRA_TABLE_ID, label: "Task Extra" },
] as const;

function getTableLabel(id: string): string {
  return TABLES.find((t) => t.id === id)?.label ?? id;
}

export default function DatabaseInspector() {
  const router = useRouter();
  const store = useStore();
  const queries = useQueries();
  const [activeTable, setActiveTable] = useState<string>(TASK_TABLE_ID);
  const [activeTaskId, setActiveTaskId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const queryId = useActiveSessionsQuery(activeTaskId);
  const isResultTable = activeTable === queryId;

  let sortField: string | undefined = undefined;
  let desc = false;
  switch (activeTable) {
    case SUB_SESSION_TABLE_ID:
      sortField = "start";
      desc = true;
      break;
    case TASK_TABLE_ID:
      sortField = "order";
      desc = false;
      break;
  }

  const sortedRowIds = useSortedRowIds(
    activeTable,
    sortField,
    desc
  ) as string[];
  const sortedResultRowIds = useResultSortedRowIds(
    activeTable,
    sortField,
    desc
  );

  const rawIds = isResultTable ? sortedResultRowIds : sortedRowIds;
  const totalCount = rawIds.length;

  const filteredIds = useMemo(() => {
    if (!searchQuery.trim()) return rawIds as string[];
    const q = searchQuery.toLowerCase();
    return (rawIds as string[]).filter((rowId) => {
      if (rowId.toLowerCase().includes(q)) return true;
      const row = isResultTable
        ? queries?.getResultRow(activeTable, rowId)
        : store?.getRow(activeTable, rowId);
      if (!row) return false;
      return Object.values(row).some((v) =>
        String(v).toLowerCase().includes(q)
      );
    });
  }, [rawIds, searchQuery, activeTable, isResultTable, store, queries]);

  const handleItemPress = (id: string) => {
    if (activeTable === TASK_TABLE_ID) {
      setActiveTaskId(id);
    }
  };

  const handleDeletePress = () => {
    if (confirmDelete) {
      store?.delTable(activeTable);
      setConfirmDelete(false);
    } else {
      setConfirmDelete(true);
    }
  };

  useEffect(() => {
    if (queryId) setActiveTable(queryId);
  }, [queryId]);

  useEffect(() => {
    setSearchQuery("");
    setConfirmDelete(false);
  }, [activeTable]);

  const allTables = queryId
    ? [{ id: queryId, label: queryId }, ...TABLES]
    : [...TABLES];

  return (
    <ScreenWrapper>
      {/* Header */}
      <HStack className="items-center justify-between mb-3">
        <HStack className="items-center gap-3">
          <Pressable onPress={() => router.back()}>
            <ChevronLeft size={24} color="#94a3b8" />
          </Pressable>
          <Heading size="xl">Database</Heading>
        </HStack>
        <Pressable
          onPress={handleDeletePress}
          className={`items-center justify-center rounded-xl ${
            confirmDelete
              ? "bg-rose-600 px-3 py-1.5"
              : "bg-rose-50 h-9 w-9"
          }`}
        >
          {confirmDelete ? (
            <Text className="text-xs text-white font-jakarta-semibold">
              Delete {getTableLabel(activeTable)}?
            </Text>
          ) : (
            <Trash2 size={16} color="#e11d48" />
          )}
        </Pressable>
      </HStack>

      {/* Search */}
      <Input variant="rounded" size="md" className="mb-3 bg-background-0">
        <InputSlot className="pl-3">
          <InputIcon as={Search} size="sm" />
        </InputSlot>
        <InputField
          placeholder="Search rows..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </Input>

      {/* Table pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="mb-3 max-h-9"
      >
        <HStack className="gap-2">
          {allTables.map(({ id, label }) => {
            const isActive = activeTable === id;
            const count = store?.getRowCount?.(id) ?? 0;
            return (
              <Pressable
                key={id}
                onPress={() => setActiveTable(id)}
                className={`rounded-full px-3.5 py-1.5 ${
                  isActive
                    ? "bg-indigo-600"
                    : "bg-slate-100 border border-slate-200"
                }`}
              >
                <Text
                  className={`text-xs font-jakarta-semibold ${
                    isActive ? "text-white" : "text-typography-600"
                  }`}
                >
                  {label}
                  {!isResultTable || id !== queryId ? ` (${count})` : ""}
                </Text>
              </Pressable>
            );
          })}
        </HStack>
      </ScrollView>

      {/* Row count */}
      <Text className="text-xs text-typography-400 mb-2">
        {searchQuery.trim()
          ? `${filteredIds.length} of ${totalCount} rows`
          : `${totalCount} rows`}
      </Text>

      {/* Row list */}
      <FlatList
        style={{ width: "100%" }}
        ItemSeparatorComponent={() => <Box className="h-2" />}
        data={filteredIds}
        keyExtractor={(item) => item as string}
        renderItem={({ item }) => (
          <RowCard
            tableId={activeTable}
            rowId={item as string}
            onPressRow={handleItemPress}
            isResultTable={isResultTable}
            searchQuery={searchQuery}
          />
        )}
        ListEmptyComponent={
          <Box className="items-center py-8">
            <Text className="text-sm text-typography-400">
              {searchQuery.trim() ? "No matching rows" : "Table is empty"}
            </Text>
          </Box>
        }
      />

    </ScreenWrapper>
  );
}

function HighlightedText({
  text,
  query,
}: {
  text: string;
  query: string;
}) {
  if (!query.trim()) return <Text className="text-sm text-typography-900">{text}</Text>;

  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return <Text className="text-sm text-typography-900">{text}</Text>;

  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + query.length);
  const after = text.slice(idx + query.length);

  return (
    <Text className="text-sm text-typography-900">
      {before}
      <Text className="bg-amber-200 rounded-sm">{match}</Text>
      {after}
    </Text>
  );
}

function RowCard({
  tableId,
  rowId,
  onPressRow,
  isResultTable,
  searchQuery,
}: {
  tableId: string;
  rowId: string;
  onPressRow: (id: string) => void;
  isResultTable?: boolean;
  searchQuery?: string;
}) {
  const row = useRow(tableId, rowId);
  const resultRow = useResultRow(tableId, rowId);
  const data = isResultTable ? resultRow : row;
  const entries = Object.entries(data);

  return (
    <TouchableOpacity
      onPress={() => onPressRow(rowId)}
      activeOpacity={0.7}
    >
      <Box className="rounded-2xl border border-slate-100 bg-background-0 p-4">
        {/* Row ID header */}
        <HStack className="items-center mb-2">
          <Box className="rounded-lg bg-slate-100 px-2 py-0.5">
            <HighlightedText
              text={rowId}
              query={searchQuery ?? ""}
            />
          </Box>
        </HStack>

        {/* Key-value pairs */}
        <VStack>
          {entries.map(([key, value], i) => (
            <React.Fragment key={key}>
              {i > 0 && <Divider className="my-1.5" />}
              <HStack className="justify-between items-start gap-4">
                <Text className="text-xs text-typography-400 font-jakarta pt-0.5 flex-shrink-0">
                  {key}
                </Text>
                <Box className="flex-1 items-end">
                  <HighlightedText
                    text={String(value)}
                    query={searchQuery ?? ""}
                  />
                </Box>
              </HStack>
            </React.Fragment>
          ))}
        </VStack>
      </Box>
    </TouchableOpacity>
  );
}
