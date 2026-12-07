import { useLocalSearchParams, useRouter } from "expo-router";
import { SessionSummaryScreen } from "@/features/tasks/components/SessionSummaryScreen";

export default function SessionSummary() {
  const { sessionId, taskId } = useLocalSearchParams<{
    sessionId: string;
    taskId: string;
  }>();
  const router = useRouter();

  const handleDone = () => {
    router.replace("/tabs/(tabs)/current-task");
  };

  return (
    <SessionSummaryScreen
      sessionId={sessionId ?? ""}
      taskId={taskId ?? ""}
      onDone={handleDone}
    />
  );
}
