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
import { EllipsisVertical, Pause, Play } from "lucide-react-native";
import { formatSession, secondsToFormattedTime } from "../utils/formatTime";
import useAppState from "@/hooks/useAppStateChange";
import {
  SESSION_TABLE_ID,
  SUB_SESSION_TABLE_ID,
  SUBTASK_TABLE_ID,
  TASK_EXTRA_TABLE_ID,
  TASK_TABLE_ID,
} from "@/store";
import {
  useResultSortedRowIds,
  useResultTable,
  useRow,
} from "tinybase/ui-react";
import { Session, SubSession, Subtask, Task, TaskExtra } from "../types";
import {
  useActiveSessionsQuery,
  useActiveSubSessionsQuery,
  useActiveTaskSessionsTable,
} from "@/store/hooks/queries/useActiveSessionsQuery";
import {
  subSessionMs,
  durationWithin,
  type RollupSubSession,
} from "../utils/sessionRollups";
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
import { Menu, MenuItem, MenuItemLabel } from "@/components/ui/menu";
import SubtaskList from "./SubtaskList";
import BreakdownSheet from "./BreakdownSheet";
import { SubtaskCompletionSummary } from "./SubtaskCompletionSummary";
import { CompleteWithSubtasksDialog } from "./CompleteWithSubtasksDialog";
import { useBreakdown } from "../hooks/useBreakdown";
import { useBreakdownPrompt } from "../hooks/useBreakdownPrompt";
import { useCompleteWithSubtasks } from "../hooks/useCompleteWithSubtasks";
import { useSubtasks } from "../hooks/useSubtasks";
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
} from "@/components/ui/alert-dialog";
import { ScrollViewScreenWrapper } from "@/components/ui/wrapper/ScreenWrapper";

/** A result table of sub-session rows → the flat slices the rollups consume. */
const tableToSubSessions = (
  table: Record<string, Record<string, unknown>>,
): RollupSubSession[] =>
  Object.values(table).map((row) => ({
    sessionId: row.sessionId as string | undefined,
    start: row.start as string,
    end: (row.end as string) || undefined,
  }));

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
                Math.floor(subSessionMs({ start, end }) / 1000),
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

/**
 * Secondary, smaller parent-total readout shown beneath the prominent subtask
 * timer when a subtask is active. `offsetSeconds` is the parent task's total
 * elapsed across all its sessions (already includes the running sub-session up
 * to its last recompute); it ticks forward locally between recomputes, pausing
 * with the timer — mirroring `Stopwatch`'s offset-then-tick pattern.
 */
function ParentTotalReadout({
  offsetSeconds,
  isPaused,
}: {
  offsetSeconds: number;
  isPaused: boolean;
}) {
  const [seconds, setSeconds] = useState(offsetSeconds);

  useEffect(() => {
    setSeconds(offsetSeconds);
  }, [offsetSeconds]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (isPaused) return;
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isPaused]);

  return (
    <Text className="text-sm text-slate-400 text-center">
      Task total {secondsToFormattedTime(seconds)}
    </Text>
  );
}

interface TaskTimerProps {
  id: string;
}

export default function TaskTimer({ id }: TaskTimerProps) {
  const task = useRow(TASK_TABLE_ID, id) as Task;
  const taskExtra = useRow(TASK_EXTRA_TABLE_ID, id) as TaskExtra;

  const [showSessions, setShowSessions] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(false);
  // Last-subtask flow (ticket 08). `showAddAnother` opens the "add another
  // subtask?" prompt once `completeSubtask` reports the last subtask was just
  // completed; declining it completes the parent and flips `showSummary`, which
  // surfaces the per-subtask completion summary. Both also suppress the
  // active-session redirect below — `completeSubtask`/`complete` clear the
  // active session/task, which would otherwise navigate away before the user
  // can answer the prompt or read the summary.
  const [showAddAnother, setShowAddAnother] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [offset, setOffset] = useState(0);
  const [parentTotalOffset, setParentTotalOffset] = useState(0);
  const {
    isTimerPaused,
    complete,
    isCompleting,
    togglePause,
    activeSessionId,
    cancel,
    start,
  } = useSession();
  const { completeSubtask, addSubtask, getSubtasks } = useBreakdown();
  // Overtime auto-prompt (User Stories 1 & 2). Reads the active task internally;
  // `shouldPrompt` latches true once the timer crosses the estimate and stays
  // true until `dismiss()` (or a breakdown exists).
  const { shouldPrompt, dismiss } = useBreakdownPrompt();
  const { activeTaskId } = useActiveTask();
  const subSessionsQueryId = useActiveSubSessionsQuery(activeSessionId);
  const subSessionsTable = useResultTable(subSessionsQueryId);
  const allTaskSessionsQueryId = useActiveSessionsQuery(id);
  const allTaskSessions = useResultSortedRowIds(
    allTaskSessionsQueryId,
    "start",
    false,
  );
  const appState = useAppState();
  const estimatedSeconds = getEstimateSeconds(taskExtra?.estimatedDuration);

  // --- subtask-active branch -------------------------------------------------
  // The active session carries a `subtaskId` once the task has been broken down
  // (ticket 01/02). When present we render a dual display: a prominent subtask
  // timer (its ring driven by the subtask's own estimate) plus a secondary
  // parent-total readout. Read the subtask row reactively so switching subtasks
  // (ticket 07/08) re-renders with the new estimate.
  const activeSession = useRow(SESSION_TABLE_ID, activeSessionId) as Session;
  const activeSubtaskId = activeSession?.subtaskId ?? "";
  const activeSubtask = useRow(SUBTASK_TABLE_ID, activeSubtaskId) as Subtask;
  const isSubtaskActive = Boolean(activeSubtaskId);
  const subtaskEstimatedSeconds = getEstimateSeconds(
    activeSubtask?.estimatedDuration,
  );
  // Whether this task has a breakdown, and how many subtasks are still
  // unfinished — via the shared selector (a live read), so the subtask list and
  // the "Break down task" overflow entry point appear/disappear as soon as a
  // breakdown is created, and the direct-completion confirmation gets its count.
  const { hasBreakdown, incompleteCount: incompleteSubtaskCount } =
    useSubtasks(id);
  // Parent total = sum across ALL the task's sessions' sub-sessions.
  const parentSessionsTable = useActiveTaskSessionsTable(id);

  const handleCancelSession = () => {
    cancel();
  };

  /**
   * Complete the parent. A broken-down task surfaces the per-subtask summary on
   * completion (User Story 22) — the same summary the last-subtask path shows;
   * the `showSummary` flag also suppresses the active-session redirect below
   * while it's open. Non-broken-down completion is unchanged.
   */
  const completeTask = async () => {
    if (hasBreakdown) setShowSummary(true);
    await complete(id);
  };

  // Direct parent completion while incomplete subtasks remain (ticket 09). The
  // shared flow confirms first when the breakdown has unfinished subtasks, then
  // marks them complete and runs `completeTask`; no breakdown → immediate.
  const completeFlow = useCompleteWithSubtasks({
    taskId: id,
    hasBreakdown,
    incompleteSubtaskCount,
    onComplete: completeTask,
  });

  // Overtime auto-prompt (User Story 1): auto-open the breakdown sheet the
  // moment the task crosses its estimate with no breakdown yet. It's the SAME
  // sheet the overflow menu opens (one `showBreakdown`), so the two entry
  // points never double-fire.
  useEffect(() => {
    if (shouldPrompt) setShowBreakdown(true);
  }, [shouldPrompt]);

  // Dismissing the sheet calls `dismiss()` so the overtime prompt never
  // re-fires this session for this task (User Story 2) — and, while
  // `shouldPrompt` is still latched true, stops the effect above from
  // immediately reopening it.
  const handleCloseBreakdown = () => {
    setShowBreakdown(false);
    dismiss();
  };

  /**
   * A subtask's complete control was tapped (ticket 08). The hook ends the
   * current Session and marks the subtask done; on a mid-list subtask it has
   * already started a Session on the next one, so the dual timer auto-advances
   * to 0:00 reactively and there's nothing more to do here. On the last
   * incomplete subtask it returns `lastSubtask: true` and leaves the session
   * ended — we then prompt "add another?".
   */
  const handleCompleteSubtask = (subtaskId: string) => {
    const result = completeSubtask(subtaskId);
    if (result.lastSubtask) {
      setShowAddAnother(true);
    }
  };

  /** "Add another?" → yes: append a subtask and start a Session on it. */
  const handleAddAnother = () => {
    const nextNumber = getSubtasks(id).length + 1;
    const newSubtaskId = addSubtask(id, `Part ${nextNumber}`);
    start(id, newSubtaskId);
    setShowAddAnother(false);
  };

  /**
   * "Add another?" → no: every subtask is done, so complete the parent (no
   * "incomplete remain" confirmation — that path is ticket 09) and surface the
   * per-subtask completion summary.
   */
  const handleDeclineAddAnother = async () => {
    // Open the summary BEFORE completing: `complete` clears the active
    // session/task synchronously, so the summary flag must already suppress the
    // redirect or the screen tears down before the summary can mount.
    setShowAddAnother(false);
    setShowSummary(true);
    await complete(id);
  };

  useEffect(() => {
    if (appState === "active" && id) {
      const table = isSubtaskActive ? subSessionsTable : parentSessionsTable;
      const totalSessionsDuration = Math.floor(
        durationWithin(tableToSubSessions(table)) / 1000,
      );
      setOffset(totalSessionsDuration);
    }
  }, [appState, isSubtaskActive, subSessionsTable, parentSessionsTable]);

  useEffect(() => {
    if (appState === "active" && id) {
      setParentTotalOffset(
        Math.floor(durationWithin(tableToSubSessions(parentSessionsTable)) / 1000),
      );
    }
  }, [appState, parentSessionsTable, id]);

  // Completing the last subtask (and then the parent) clears the active
  // session/task; stay mounted while the "add another?" prompt or the
  // completion summary is open so they aren't torn down mid-flow.
  if ((!activeSessionId || !activeTaskId) && !showAddAnother && !showSummary)
    return <Redirect href="/tabs/(tabs)/current-task" />;

  return (
    <ScrollViewScreenWrapper>
      <VStack className="flex-1 items-center gap-6">
        <VStack
          space="md"
          className={`rounded-lg w-full border border-slate-100 bg-white p-4`}
        >
          <HStack className="justify-between items-start">
            <VStack className="flex gap-3">
              <Heading size="xl">{task?.content}</Heading>
              {task?.description ? (
                <Heading size="lg" className="text-primary-300">
                  {task?.description}
                </Heading>
              ) : null}
              {activeSubtask ? (
                <Heading size="lg" className="text-primary-600 pl-4">
                  {activeSubtask.title}
                </Heading>
              ) : null}
            </VStack>
            {!hasBreakdown ? (
              // Overflow entry point #2: "Break down task" opens the shared
              // BreakdownSheet. Only offered while the task has no breakdown yet.
              <Menu
                placement="top"
                offset={5}
                trigger={(triggerProps) => (
                  <Button
                    size="lg"
                    variant="link"
                    action="secondary"
                    {...triggerProps}
                  >
                    <ButtonIcon as={EllipsisVertical} />
                  </Button>
                )}
              >
                <MenuItem
                  key="break-down"
                  textValue="Break down task"
                  onPress={() => setShowBreakdown(true)}
                >
                  <MenuItemLabel size="sm">Break down task</MenuItemLabel>
                </MenuItem>
              </Menu>
            ) : null}
          </HStack>
        </VStack>
        {isSubtaskActive ? (
          // Dual display: prominent subtask elapsed (ring uses the subtask's
          // own estimate; overtime is a color change via TimerDial, no prompt)
          // + a secondary parent-total readout. `offset` is the active
          // session's sub-session sum, i.e. the current subtask's elapsed time.
          <VStack className="flex gap-2 items-center">
            <Stopwatch
              offset={offset}
              estimatedSeconds={subtaskEstimatedSeconds}
              isPaused={isTimerPaused}
              onToggleIsPaused={togglePause}
              hideControls
            />
            <ParentTotalReadout
              offsetSeconds={parentTotalOffset}
              isPaused={isTimerPaused}
            />
          </VStack>
        ) : (
          // No subtask active — single-timer behavior, exactly as before.
          <Stopwatch
            offset={offset}
            estimatedSeconds={estimatedSeconds}
            isPaused={isTimerPaused}
            onToggleIsPaused={togglePause}
            hideControls
          />
        )}
        {hasBreakdown ? (
          // Subtask list below the timer: completion state, the active subtask,
          // tap-to-switch, delete-if-not-started, and an always-visible "Add
          // subtask" button at the bottom (ticket 07). The per-subtask complete
          // control is added by ticket 08 inside SubtaskList's row.
          <SubtaskList
            taskId={id}
            activeSubtaskId={activeSubtaskId}
            onCompleteSubtask={handleCompleteSubtask}
          />
        ) : null}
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
            onPress={completeFlow.requestComplete}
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
          {/* {!hasBreakdown ? (
          // Overflow entry point #2: "Break down task" opens the shared
          // BreakdownSheet. Only offered while the task has no breakdown yet.
          <Menu
            placement="top"
            offset={5}
            trigger={(triggerProps) => (
              <Button
                size="lg"
                variant="link"
                action="secondary"
                {...triggerProps}
              >
                <ButtonIcon as={EllipsisVertical} />
                <ButtonText>More</ButtonText>
              </Button>
            )}
          >
            <MenuItem
              key="break-down"
              textValue="Break down task"
              onPress={() => setShowBreakdown(true)}
            >
              <MenuItemLabel size="sm">Break down task</MenuItemLabel>
            </MenuItem>
          </Menu>
        ) : null} */}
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
              data={allTaskSessions}
              keyExtractor={(item: string) => item}
              contentContainerStyle={{ gap: 8 }}
              renderItem={({ item }: { item: string }) => (
                <SubSessionRow item={item} />
              )}
            />
          </ActionsheetContent>
        </Actionsheet>

        <BreakdownSheet
          taskId={id}
          isOpen={showBreakdown}
          onClose={handleCloseBreakdown}
        />

        {/* Last subtask done → offer to extend the breakdown before finishing. */}
        <AlertDialog isOpen={showAddAnother} onClose={handleDeclineAddAnother}>
          <AlertDialogBackdrop />
          <AlertDialogContent>
            <AlertDialogHeader>
              <Heading size="md">Add another subtask?</Heading>
            </AlertDialogHeader>
            <AlertDialogBody className="mt-2 mb-4">
              <Text>
                {`You've completed every subtask. Add another to keep going, or finish the task.`}
              </Text>
            </AlertDialogBody>
            <AlertDialogFooter className="gap-2">
              <Button
                variant="outline"
                action="secondary"
                onPress={handleDeclineAddAnother}
                isDisabled={isCompleting}
              >
                <ButtonText>Finish task</ButtonText>
              </Button>
              <Button action="primary" onPress={handleAddAnother}>
                <ButtonText>Add subtask</ButtonText>
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Direct completion with incomplete subtasks remaining → confirm first,
          then mark the rest done and complete the parent (ticket 09). */}
        <CompleteWithSubtasksDialog
          isOpen={completeFlow.showConfirm}
          onClose={completeFlow.cancel}
          onConfirm={completeFlow.confirm}
          incompleteSubtaskCount={incompleteSubtaskCount}
          isCompleting={isCompleting}
        />

        {/* Parent completed via the last-subtask flow → where the time went. */}
        <Actionsheet isOpen={showSummary} onClose={() => setShowSummary(false)}>
          <ActionsheetBackdrop />
          <ActionsheetContent>
            <ActionsheetDragIndicatorWrapper>
              <ActionsheetDragIndicator />
            </ActionsheetDragIndicatorWrapper>
            <VStack className="w-full p-2 gap-3">
              <Heading size="md">Task complete</Heading>
              <SubtaskCompletionSummary taskId={id} />
            </VStack>
          </ActionsheetContent>
        </Actionsheet>
      </VStack>
    </ScrollViewScreenWrapper>
  );
}
