import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogBody,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
} from "@/components/ui/alert-dialog";
import { Button, ButtonText } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";

/**
 * Confirmation shown when completing a task directly while its breakdown still
 * has incomplete subtasks (spec "Parent completion", User Story 15). Shared by
 * the three completion call sites (`TaskTimer`, `MissionTask`, `TaskListItem`)
 * so the 1-vs-N copy lives in one place. Drive it with
 * {@link useCompleteWithSubtasks}, which owns the open/confirm/cancel state.
 *
 * Full word `subtask` throughout — distinct from `subSession`.
 */
export interface CompleteWithSubtasksDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  /** Number of still-incomplete subtasks — drives the 1-vs-N copy. */
  incompleteSubtaskCount: number;
  /** Disables the actions while a completion is in flight. */
  isCompleting: boolean;
}

export function CompleteWithSubtasksDialog({
  isOpen,
  onClose,
  onConfirm,
  incompleteSubtaskCount,
  isCompleting,
}: CompleteWithSubtasksDialogProps) {
  return (
    <AlertDialog isOpen={isOpen} onClose={onClose}>
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <Heading size="md">Complete task?</Heading>
        </AlertDialogHeader>
        <AlertDialogBody className="mt-2 mb-4">
          <Text>
            {incompleteSubtaskCount === 1
              ? "1 subtask is unfinished. Completing the task will mark it complete."
              : `${incompleteSubtaskCount} subtasks are unfinished. Completing the task will mark them complete.`}
          </Text>
        </AlertDialogBody>
        <AlertDialogFooter className="gap-2">
          <Button
            variant="outline"
            action="secondary"
            onPress={onClose}
            isDisabled={isCompleting}
          >
            <ButtonText>Keep working</ButtonText>
          </Button>
          <Button
            action="positive"
            onPress={onConfirm}
            isDisabled={isCompleting}
          >
            <ButtonText>Complete task</ButtonText>
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default CompleteWithSubtasksDialog;
