import { Card } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { useActiveTask } from "../hooks/useActiveTask";
import { useSession } from "../hooks/useSession";
import Stopwatch from "./Stopwatch";
import { HStack } from "@/components/ui/hstack";
import { Button, ButtonIcon, ButtonText } from "@/components/ui/button";
import { VStack } from "@/components/ui/vstack";
import { useEffect, useState } from "react";
import { Heading } from "@/components/ui/heading";
import { Pause, Play } from "lucide-react-native";
import { formatSession, secondsToFormattedTime } from "../utils/formatTime";
import { parseISO } from "date-fns";
import useAppState from "@/hooks/useAppStateChange";
import {
  SUB_SESSION_TABLE_ID,
  TASK_EXTRA_TABLE_ID,
  TASK_TABLE_ID,
} from "@/store";
import {
  useResultSortedRowIds,
  useResultTable,
  useRow,
} from "tinybase/ui-react";
import { SubSession, Task, TaskExtra } from "../types";
import { useActiveSubSessionsQuery } from "@/store/hooks/queries/useActiveSessionsQuery";
import { sumSessionsDurationTable } from "../utils/sumSessionsDurationMs";
import { Redirect } from "expo-router";
import { MarkCompleteButton } from "./Buttons/MarkCompleteButton";
import {
  Actionsheet,
  ActionsheetContent,
  ActionsheetBackdrop,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
  ActionsheetFlatList,
} from "@/components/ui/actionsheet";

function SubSessionRow({ item }: { item: string }) {
  const subSession = useRow(SUB_SESSION_TABLE_ID, item) as SubSession;
  const { start, end } = subSession;
  return (
    <Card>
      <HStack className="flex justify-between items-center">
        <VStack className="flex align-center">
          {end ? (
            <Text className="text-bold">
              {secondsToFormattedTime(
                Math.floor(
                  (parseISO(end).getTime() - parseISO(start).getTime()) / 1000,
                ),
              )}
            </Text>
          ) : null}
          <Text size="xs" className="inline-block align-middle">
            {formatSession([start, end || null])}
          </Text>
        </VStack>
      </HStack>
    </Card>
  );
}

function getEstimateSeconds(duration: number | undefined) {
  return duration !== undefined ? duration * 60 : undefined;
}

interface TaskTimerProps {
  id: string;
}

export default function TaskTimer({ id }: TaskTimerProps) {
  const task = useRow(TASK_TABLE_ID, id) as Task;
  const taskExtra = useRow(TASK_EXTRA_TABLE_ID, id) as TaskExtra;

  const [showSessions, setShowSessions] = useState(false);
  const [offset, setOffset] = useState(0);
  const {
    isTimerPaused,
    complete,
    isCompleting,
    togglePause,
    activeSessionId,
    cancel,
  } = useSession();
  const { activeTaskId } = useActiveTask();
  const subSessionsQueryId = useActiveSubSessionsQuery(activeSessionId);
  const sessions = useResultSortedRowIds(subSessionsQueryId, "start", false);
  const subSessionsTable = useResultTable(subSessionsQueryId);
  const appState = useAppState();
  const estimatedSeconds = getEstimateSeconds(taskExtra?.estimatedDuration);

  const handleCancelSession = () => {
    cancel();
  };

  const handleComplete = () => {
    complete(id);
  };

  useEffect(() => {
    if (appState === "active" && id) {
      console.log({ subSessionsTable });
      const totalSessionsDuration = sumSessionsDurationTable(subSessionsTable); // getTotalSessionsDuration();
      console.log({ totalSessionsDuration });
      setOffset(totalSessionsDuration);
    }
  }, [appState, subSessionsTable]);

  if (!activeSessionId || !activeTaskId)
    return <Redirect href="/tabs/(tabs)/current-task" />;

  return (
    <VStack className="flex-1 items-center gap-6 py-5">
      <VStack className="flex-1 w-full justify-center">
        <VStack className="flex gap-3 items-center">
          <Heading size="xl">{task?.content}</Heading>
          <Heading size="lg" className="text-primary-300">
            {task?.description}
          </Heading>
        </VStack>
        <Stopwatch
          offset={offset}
          estimatedSeconds={estimatedSeconds}
          isPaused={isTimerPaused}
          onToggleIsPaused={togglePause}
          hideControls
        />
        <VStack className="w-full gap-3">
          {isTimerPaused ? (
            <Button size="lg" action="primary" onPress={togglePause}>
              <ButtonIcon as={Play} />
              <ButtonText>Resume</ButtonText>
            </Button>
          ) : (
            <Button size="lg" action="secondary" onPress={togglePause}>
              <ButtonIcon as={Pause} />
              <ButtonText>Pause</ButtonText>
            </Button>
          )}
          <MarkCompleteButton
            onPress={handleComplete}
            isDisabled={isCompleting}
          />
          <Button
            size="lg"
            variant="outline"
            action="negative"
            onPress={handleCancelSession}
          >
            <ButtonText>Cancel Session</ButtonText>
          </Button>
          <Button
            size="lg"
            variant="link"
            action="secondary"
            onPress={() => setShowSessions(true)}
          >
            <ButtonText>Sessions</ButtonText>
          </Button>
        </VStack>
      </VStack>

      <Actionsheet
        isOpen={showSessions}
        onClose={() => setShowSessions(false)}
      >
        <ActionsheetBackdrop />
        <ActionsheetContent>
          <ActionsheetDragIndicatorWrapper>
            <ActionsheetDragIndicator />
          </ActionsheetDragIndicatorWrapper>
          <Heading size="md" className="mb-3">
            Sessions
          </Heading>
          <ActionsheetFlatList
            data={sessions}
            keyExtractor={(item: string) => item}
            contentContainerStyle={{ gap: 8 }}
            renderItem={({ item }: { item: string }) => (
              <SubSessionRow item={item} />
            )}
          />
        </ActionsheetContent>
      </Actionsheet>
    </VStack>
  );
}
