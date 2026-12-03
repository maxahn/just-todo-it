import { Check, CircleCheck, Plus, X } from "lucide-react-native";
import { useTable } from "tinybase/ui-react";
import { SUBTASK_TABLE_ID } from "@/store";
import { Button, ButtonIcon, ButtonText } from "@/components/ui/button";
import { HStack } from "@/components/ui/hstack";
import { Icon } from "@/components/ui/icon";
import { Pressable } from "@/components/ui/pressable";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { useBreakdown } from "../hooks/useBreakdown";
import type { Subtask } from "../types";

/**
 * The subtask list shown below the timer once a task has been broken down
 * (spec "Subtask list in timer view"; User Stories 13, 16, 17). Reads the
 * parent's subtasks reactively — the same live `useTable` read as
 * `TaskListItem`/`useBreakdownPrompt`, filtered to this parent — so the list
 * reflects completion, switching and add/remove without a manual refresh.
 *
 * Presentation + wiring only; all mutation goes through `useBreakdown`:
 * - tapping an incomplete, non-active subtask → `switchToSubtask` (ends the
 *   current Session, starts a new one on the tapped subtask);
 * - the always-visible "Add subtask" button → `addSubtask`;
 * - deleting a not-yet-started subtask → `removeSubtask` (it already rejects
 *   completed or active-session subtasks, so only incomplete, non-active rows
 *   expose the control).
 *
 * The per-subtask COMPLETE control (ticket 08) slots into {@link SubtaskRow}'s
 * trailing controls next to the delete X. It calls up through `onComplete`;
 * `useBreakdown().completeSubtask` (and the resulting "add another?" prompt on
 * the last subtask) is owned by `TaskTimer`, which passes `onCompleteSubtask`.
 *
 * Full word `subtask` throughout — distinct from `subSession` (a timer segment).
 */
export interface SubtaskListProps {
  /** The parent task whose subtasks are listed. */
  taskId: string;
  /** The subtask the active Session is attributed to (highlighted, not tappable). */
  activeSubtaskId: string;
  /**
   * Called when a subtask's complete control is tapped. `TaskTimer` runs
   * `completeSubtask` and reacts to its result (auto-advance vs. the
   * last-subtask "add another?" prompt) — this component only surfaces the
   * control and reports the tap.
   */
  onCompleteSubtask: (subtaskId: string) => void;
}

function SubtaskRow({
  subtask,
  isActive,
  onSwitch,
  onRemove,
  onComplete,
}: {
  subtask: Subtask;
  isActive: boolean;
  onSwitch: () => void;
  onRemove: () => void;
  onComplete: () => void;
}) {
  const { isCompleted } = subtask;
  // Only incomplete, non-active subtasks can be switched to or removed —
  // mirrors what `switchToSubtask`/`removeSubtask` accept.
  const canSwitch = !isCompleted && !isActive;

  return (
    <Pressable
      onPress={canSwitch ? onSwitch : undefined}
      disabled={!canSwitch}
      accessibilityRole="button"
      accessibilityLabel={`Subtask ${subtask.title}`}
      className={`w-full rounded-md border p-3 ${
        isActive
          ? "border-primary-400 bg-background-50"
          : "border-outline-100"
      }`}
    >
      <HStack className="w-full items-center justify-between gap-2">
        <HStack className="flex-1 items-center gap-2">
          {isCompleted ? (
            <Icon as={Check} size="sm" className="text-success-600" />
          ) : null}
          <Text
            className={`flex-1 ${
              isCompleted ? "text-typography-400 line-through" : ""
            }`}
          >
            {subtask.title}
          </Text>
        </HStack>
        {isActive ? (
          <Text size="xs" className="text-primary-500">
            Active
          </Text>
        ) : null}
        <HStack className="items-center gap-1">
          {!isCompleted ? (
            // Per-subtask complete control (ticket 08). Available on every
            // incomplete subtask — including the active one. `completeSubtask`
            // ends the current Session and either auto-advances to the next
            // subtask or (on the last) triggers the "add another?" prompt,
            // all handled by TaskTimer via `onComplete`.
            <Pressable
              onPress={onComplete}
              accessibilityRole="button"
              accessibilityLabel={`Complete subtask ${subtask.title}`}
              className="p-1"
            >
              <Icon as={CircleCheck} size="sm" className="text-success-600" />
            </Pressable>
          ) : null}
          {canSwitch ? (
            <Pressable
              onPress={onRemove}
              accessibilityLabel={`Remove subtask ${subtask.title}`}
              className="p-1"
            >
              <Icon as={X} size="sm" className="text-typography-400" />
            </Pressable>
          ) : null}
        </HStack>
      </HStack>
    </Pressable>
  );
}

export function SubtaskList({
  taskId,
  activeSubtaskId,
  onCompleteSubtask,
}: SubtaskListProps) {
  const { addSubtask, removeSubtask, switchToSubtask } = useBreakdown();
  // Live read so the list re-renders on complete / switch / add / remove.
  const subtasksTable = useTable(SUBTASK_TABLE_ID);
  const subtasks: Subtask[] = Object.entries(subtasksTable)
    .filter(([, row]) => row.parentTaskId === taskId)
    .map(([id, row]) => ({
      id,
      parentTaskId: row.parentTaskId as string,
      title: row.title as string,
      order: row.order as number,
      ...(row.estimatedDuration !== undefined
        ? { estimatedDuration: row.estimatedDuration as number }
        : {}),
      isCompleted: Boolean(row.isCompleted),
    }))
    .sort((a, b) => a.order - b.order);

  const handleAdd = () =>
    addSubtask(taskId, `Part ${subtasks.length + 1}`);

  return (
    <VStack className="w-full gap-2">
      {subtasks.map((subtask) => (
        <SubtaskRow
          key={subtask.id}
          subtask={subtask}
          isActive={subtask.id === activeSubtaskId}
          onSwitch={() => switchToSubtask(subtask.id)}
          onRemove={() => removeSubtask(subtask.id)}
          onComplete={() => onCompleteSubtask(subtask.id)}
        />
      ))}
      <Button
        variant="outline"
        action="secondary"
        size="md"
        onPress={handleAdd}
      >
        <ButtonIcon as={Plus} />
        <ButtonText>Add subtask</ButtonText>
      </Button>
    </VStack>
  );
}

export default SubtaskList;
