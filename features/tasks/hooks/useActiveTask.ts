import { useStore, useValue } from "tinybase/ui-react";
import { TASK_EXTRA_TABLE_ID } from "@/store";
import type { TaskExtraUpdate } from "../types";

/**
 * Active Task module. The single task currently selected for focus (GLOSSARY:
 * "Active Task"). A plain hook reading TinyBase directly — there is no context
 * or provider (ADR 0001).
 *
 * Scope is selection + local metadata only; opening a Session belongs to
 * `useSession().start`.
 */
export function useActiveTask() {
  const store = useStore();
  const activeTaskId = useValue("activeTaskId") as string;

  /** Select a task as the Active Task. Does NOT start a Session. */
  const setActiveTask = (id: string) => {
    store?.setValue("activeTaskId", id);
  };

  /**
   * Edit the local-only metadata of a task (anxietyLevel/difficulty). Local
   * only — does NOT hit the network. Estimated Duration write-back lives in
   * `setEstimatedDuration`.
   */
  const updateTaskExtra = (id: string, update: TaskExtraUpdate) => {
    store?.setPartialRow(TASK_EXTRA_TABLE_ID, id, update);
  };

  /**
   * Set (or clear with `null`) a task's Estimated Duration. Local-only — the
   * estimate lives in `tasks_extra` and is not written back to Todoist.
   */
  const setEstimatedDuration = (id: string, minutes: number | null) => {
    if (minutes === null) {
      store?.delCell(TASK_EXTRA_TABLE_ID, id, "estimatedDuration");
    } else {
      store?.setPartialRow(TASK_EXTRA_TABLE_ID, id, {
        estimatedDuration: minutes,
      });
    }
  };

  return {
    activeTaskId,
    setActiveTask,
    updateTaskExtra,
    setEstimatedDuration,
  };
}
