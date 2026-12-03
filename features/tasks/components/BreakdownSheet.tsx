import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react-native";
import {
  Actionsheet,
  ActionsheetBackdrop,
  ActionsheetContent,
  ActionsheetDragIndicator,
  ActionsheetDragIndicatorWrapper,
  ActionsheetScrollView,
} from "@/components/ui/actionsheet";
import { Button, ButtonIcon, ButtonText } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { HStack } from "@/components/ui/hstack";
import { Icon } from "@/components/ui/icon";
import { Input, InputField } from "@/components/ui/input";
import { Pressable } from "@/components/ui/pressable";
import { Switch } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import { VStack } from "@/components/ui/vstack";
import { useBreakdown, type SubtaskDraft } from "../hooks/useBreakdown";
import { FlexibleDurationInput } from "./FlexibleDurationInput";

/**
 * The shared breakdown bottom sheet. All three breakdown entry points open the
 * same sheet: the timer-screen overflow menu (ticket 07), the task detail view
 * (ticket 13) and the overtime auto-prompt (ticket 04). It renders over the
 * timer via Gluestack's `Actionsheet`, keeping the timer visible (User Story 5).
 *
 * Presentation only — all business logic lives in `useBreakdown`. The sheet
 * collects subtask titles (first pre-filled "Part 1") and optional per-subtask
 * estimates, enforces the minimum of 2 non-empty subtasks before confirming,
 * then calls `createBreakdown(taskId, drafts)` and closes.
 *
 * Full word `subtask` throughout — distinct from `subSession` (a timer segment).
 */
export interface BreakdownSheetProps {
  /** The parent task being broken down. */
  taskId: string;
  /** Whether the sheet is visible. */
  isOpen: boolean;
  /** Called when the sheet is dismissed (backdrop/drag) or after a confirm. */
  onClose: () => void;
}

/** A single editable subtask row in the sheet (local draft, not yet created). */
type DraftRow = {
  title: string;
  estimateEnabled: boolean;
  /** Estimate in minutes; only sent when `estimateEnabled`. */
  estimateMinutes: number;
};

/** Default estimate shown when a row's optional estimate is toggled on. */
const DEFAULT_ESTIMATE_MINUTES = 25;

const makeRow = (title: string): DraftRow => ({
  title,
  estimateEnabled: false,
  estimateMinutes: DEFAULT_ESTIMATE_MINUTES,
});

/** Fresh drafts for a new breakdown: one pre-filled "Part 1" (User Story 6). */
const initialRows = (): DraftRow[] => [makeRow("Part 1")];

export function BreakdownSheet({ taskId, isOpen, onClose }: BreakdownSheetProps) {
  const { createBreakdown } = useBreakdown();
  const [rows, setRows] = useState<DraftRow[]>(initialRows);

  // Reset to a fresh "Part 1" each time the sheet opens so a reopened sheet
  // never shows stale drafts from a previous (confirmed or dismissed) attempt.
  useEffect(() => {
    if (isOpen) setRows(initialRows());
  }, [isOpen]);

  const updateRow = (index: number, patch: Partial<DraftRow>) =>
    setRows((current) =>
      current.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    );

  const addRow = () =>
    setRows((current) => [...current, makeRow(`Part ${current.length + 1}`)]);

  const removeRow = (index: number) =>
    setRows((current) => current.filter((_, i) => i !== index));

  // Enforce the minimum: at least 2 subtasks, all with non-empty titles.
  // `createBreakdown` also rejects < 2 as a backstop.
  const canConfirm =
    rows.length >= 2 && rows.every((row) => row.title.trim().length > 0);

  const handleConfirm = () => {
    if (!canConfirm) return;
    const drafts: SubtaskDraft[] = rows.map((row) => ({
      title: row.title.trim(),
      ...(row.estimateEnabled ? { estimatedDuration: row.estimateMinutes } : {}),
    }));
    createBreakdown(taskId, drafts);
    onClose();
  };

  return (
    <Actionsheet isOpen={isOpen} onClose={onClose}>
      <ActionsheetBackdrop />
      <ActionsheetContent>
        <ActionsheetDragIndicatorWrapper>
          <ActionsheetDragIndicator />
        </ActionsheetDragIndicatorWrapper>

        <VStack className="w-full gap-1 pb-2">
          <Heading size="md">Break down task</Heading>
          <Text size="sm" className="text-typography-500">
            Split this into at least 2 subtasks.
          </Text>
        </VStack>

        <ActionsheetScrollView className="w-full">
          <VStack className="w-full gap-4 py-2">
            {rows.map((row, index) => (
              <VStack key={index} className="w-full gap-2">
                <HStack className="w-full items-center gap-2">
                  <Input variant="outline" size="md" className="flex-1">
                    <InputField
                      value={row.title}
                      placeholder={`Part ${index + 1}`}
                      onChangeText={(title: string) =>
                        updateRow(index, { title })
                      }
                    />
                  </Input>
                  {rows.length > 1 ? (
                    <Pressable
                      onPress={() => removeRow(index)}
                      accessibilityLabel={`Remove subtask ${index + 1}`}
                      className="p-2"
                    >
                      <Icon as={X} />
                    </Pressable>
                  ) : null}
                </HStack>

                <HStack className="items-center justify-between">
                  <Text size="sm" className="text-typography-500">
                    Estimate
                  </Text>
                  <Switch
                    value={row.estimateEnabled}
                    onValueChange={(estimateEnabled: boolean) =>
                      updateRow(index, { estimateEnabled })
                    }
                  />
                </HStack>
                {row.estimateEnabled ? (
                  <FlexibleDurationInput
                    value={row.estimateMinutes}
                    onChange={(estimateMinutes) =>
                      updateRow(index, { estimateMinutes })
                    }
                  />
                ) : null}
              </VStack>
            ))}

            <Button
              variant="outline"
              action="secondary"
              size="md"
              onPress={addRow}
            >
              <ButtonIcon as={Plus} />
              <ButtonText>Add subtask</ButtonText>
            </Button>
          </VStack>
        </ActionsheetScrollView>

        <VStack className="w-full pt-2">
          <Button
            size="lg"
            action="primary"
            isDisabled={!canConfirm}
            onPress={handleConfirm}
          >
            <ButtonText>Confirm</ButtonText>
          </Button>
        </VStack>
      </ActionsheetContent>
    </Actionsheet>
  );
}

export default BreakdownSheet;
