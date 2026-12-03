import { useCallback, useState } from "react";
import { useBreakdown } from "./useBreakdown";

/**
 * Shared "complete the parent while subtasks remain" flow (spec "Parent
 * completion", User Story 15). Owns the confirm-dialog state and the decision of
 * whether completing needs confirmation, so the three completion call sites
 * (`TaskTimer`, `MissionTask`, `TaskListItem`) share one copy of the logic and
 * {@link CompleteWithSubtasksDialog} shares one copy of the 1-vs-N copy.
 *
 * The caller supplies `onComplete` — the actual parent completion (e.g.
 * `useSession().complete(taskId)`, optionally wrapped to surface a summary) —
 * so each screen keeps its own completion side effects. This hook only decides
 * whether to confirm first and, on confirm, marks the remaining subtasks
 * completed (`useBreakdown().completeParentWithSubtasks`) before running it.
 *
 * Full word `subtask` throughout — distinct from `subSession`.
 */
export function useCompleteWithSubtasks({
  taskId,
  hasBreakdown,
  incompleteSubtaskCount,
  onComplete,
}: {
  taskId: string;
  hasBreakdown: boolean;
  incompleteSubtaskCount: number;
  onComplete: () => void | Promise<void>;
}) {
  const { completeParentWithSubtasks } = useBreakdown();
  const [showConfirm, setShowConfirm] = useState(false);

  // Confirm only when a breakdown still has unfinished subtasks; otherwise
  // complete immediately, leaving non-broken-down completion exactly as before.
  const requestComplete = useCallback(() => {
    if (hasBreakdown && incompleteSubtaskCount > 0) {
      setShowConfirm(true);
      return;
    }
    void onComplete();
  }, [hasBreakdown, incompleteSubtaskCount, onComplete]);

  // Confirmed early completion: mark the remaining subtasks done locally, then
  // run the caller's completion.
  const confirm = useCallback(async () => {
    setShowConfirm(false);
    completeParentWithSubtasks(taskId);
    await onComplete();
  }, [completeParentWithSubtasks, taskId, onComplete]);

  const cancel = useCallback(() => setShowConfirm(false), []);

  return { showConfirm, requestComplete, confirm, cancel };
}
