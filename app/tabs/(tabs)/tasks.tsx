import { FlatList, RefreshControl } from "react-native";
import { Center } from "@/components/ui/center";
import { Box } from "@/components/ui/box";
import { useActiveTask } from "@/features/tasks/hooks/useActiveTask";
import { useSync } from "@/features/tasks/hooks/useSync";
import { useRouter } from "expo-router";
import { TaskCard } from "@/features/tasks/components/TaskCard";
import { useSortedIncompleteTasks } from "@/store/hooks/queries/useTasks";

export default function TasksListScreen() {
  const sortedTaskIds = useSortedIncompleteTasks();

  const { setActiveTask } = useActiveTask();
  const { isSyncing, sync } = useSync();
  const router = useRouter();

  const handleSetActiveTask = (id: string) => {
    setActiveTask(id);
    router.push("/");
  };

  return (
    <Center className="flex-1">
      <FlatList
        style={{ width: "100%", padding: 12 }}
        data={sortedTaskIds}
        ItemSeparatorComponent={() => <Box className="h-2" />}
        refreshControl={
          <RefreshControl
            refreshing={isSyncing}
            onRefresh={sync}
          />
        }
        renderItem={({ item: id }) => (
          <TaskCard id={id} onPressAction={() => handleSetActiveTask(id)} />
        )}
      />
    </Center>
  );
}
