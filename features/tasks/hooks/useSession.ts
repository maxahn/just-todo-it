import { useState } from "react";
import { useStore, useValue } from "tinybase/ui-react";
import {
  DISTRACTION_TABLE_ID,
  SESSION_TABLE_ID,
  SUB_SESSION_TABLE_ID,
  TASK_EXTRA_TABLE_ID,
  TASK_TABLE_ID,
} from "@/store";
import { useDeleteIncompleteSubSessions } from "@/store/hooks/queries/useActiveSessionsQuery";
import { buildSessionCompletionUpdate } from "@/store/util/backfillSessionCompletionData";
import { remoteSource } from "@/features/tasks/remote";
import type { TaskUpdate } from "../types";

/**
 * Session module. Owns the full Session lifecycle (GLOSSARY: "Session",
 * "Sub-Session"). A plain hook reading TinyBase directly — no context/provider
 * (ADR 0001).
 *
 * Public transitions are exactly `start`, `togglePause`, `cancel`, `complete`,
 * `reopen`. The sub-session / session helpers are private to this module.
 */
export function useSession() {
  const store = useStore();
  const activeSessionId = useValue("activeSessionId") as string;
  const activeSubSessionId = useValue("activeSubSessionId") as string;
  const isTimerPaused = useValue("isTimerPaused") as boolean;
  const [isCompleting, setIsCompleting] = useState(false);
  const [isReopening, setIsReopening] = useState(false);
  const deleteIncompleteSubSessions =
    useDeleteIncompleteSubSessions(activeSessionId);

  // --- private store-value setters -----------------------------------------
  const setActiveTaskId = (id: string) => store?.setValue("activeTaskId", id);
  const setActiveSessionId = (id: string) =>
    store?.setValue("activeSessionId", id);
  const setActiveSubSessionId = (id: string) =>
    store?.setValue("activeSubSessionId", id);
  const setIsTimerPaused = (paused: boolean) =>
    store?.setValue("isTimerPaused", paused);

  // --- private helpers (NOT part of the public interface) ------------------
  const updateTask = (id: string, update: TaskUpdate) => {
    store?.setPartialRow(TASK_TABLE_ID, id, update);
  };

  const startSubSession = (sessionId: string) => {
    const subSessionId = store?.addRow(SUB_SESSION_TABLE_ID, {
      sessionId,
      start: new Date().toISOString(),
    });
    if (!subSessionId) throw new Error("Failed to start sub session");
    setActiveSubSessionId(subSessionId);
    return subSessionId;
  };

  const startSession = (taskId: string, subtaskId?: string) => {
    // Snapshot the task's current dueDate so this Session is pinned to one
    // Occurrence of a recurring task (ADR 0006). Absent when the task has no
    // dueDate; never written as "".
    const occurrenceDate = store?.getCell(TASK_TABLE_ID, taskId, "dueDate") as
      | string
      | undefined;
    const sessionId = store?.addRow(SESSION_TABLE_ID, {
      taskId,
      // Only attribute the session to a subtask when one is provided; omit the
      // cell otherwise (don't write "").
      ...(subtaskId ? { subtaskId } : {}),
      ...(occurrenceDate ? { occurrenceDate } : {}),
    });
    if (!sessionId) throw new Error("Failed to start session");
    setActiveSessionId(sessionId);
    startSubSession(sessionId);
    return sessionId;
  };

  const finishSubSession = () => {
    if (!activeSubSessionId) throw new Error("No active sub session");
    store?.setPartialRow(SUB_SESSION_TABLE_ID, activeSubSessionId, {
      end: new Date().toISOString(),
    });
    setActiveSubSessionId("");
  };

  const finishSession = () => {
    if (!activeSessionId) throw new Error("No active session");
    if (!activeSubSessionId) throw new Error("No active sub session");
    setActiveSessionId("");
    finishSubSession();
  };

  // --- public transitions ---------------------------------------------------
  /** Set the Active Task and open a Session with its first Sub-Session. */
  const start = (taskId: string, subtaskId?: string) => {
    setActiveTaskId(taskId);
    startSession(taskId, subtaskId);
  };

  /** Pause ends the current Sub-Session; resume opens a new one. */
  const togglePause = () => {
    if (!activeSessionId) throw new Error("No active session");
    if (isTimerPaused) {
      startSubSession(activeSessionId);
      setIsTimerPaused(false);
      return;
    }
    finishSubSession();
    setIsTimerPaused(true);
  };

  /** Cancel: discard the incomplete Sub-Session, preserve any completed ones. */
  const cancel = () => {
    if (!activeSessionId) throw new Error("No active session");
    const hasCompletedSubSessions = deleteIncompleteSubSessions();
    if (!hasCompletedSubSessions) {
      store?.delRow(SESSION_TABLE_ID, activeSessionId);
    } else {
      store?.setPartialRow(SESSION_TABLE_ID, activeSessionId, {
        cancelledAt: new Date().toISOString(),
      });
    }
    setActiveSessionId("");
    setActiveSubSessionId("");
    setIsTimerPaused(false);
  };

  /**
   * Terminal transition: mark the task completed locally, close it in the
   * Remote Source, and finish the Session. One user action, so the Remote
   * Source close rides along (delegated to the Remote Source interface).
   */
  const complete = async (id: string) => {
    if (!id) throw new Error("No active task");
    setIsCompleting(true);
    try {
      const closePromise = remoteSource.closeTask(id);
      updateTask(id, {
        isCompleted: true,
        completedAt: new Date().toISOString(),
      });
      if (activeSessionId) {
        // Snapshot the estimate as-is; omit the cell when the task has none.
        const estimatedDuration = store?.getCell(
          TASK_EXTRA_TABLE_ID,
          id,
          "estimatedDuration",
        ) as number | undefined;
        store?.setPartialRow(
          SESSION_TABLE_ID,
          activeSessionId,
          buildSessionCompletionUpdate(
            new Date().toISOString(),
            estimatedDuration,
          ),
        );
        if (activeSubSessionId) {
          finishSession();
        } else {
          // Timer was paused — no running sub-session to finish, just clear it
          setActiveSessionId("");
          setIsTimerPaused(false);
        }
      }
      setActiveTaskId("");
      await closePromise;
    } finally {
      setIsCompleting(false);
    }
  };

  /**
   * Reverse a completion: reopen the task in the Remote Source, mark it
   * incomplete, and drop the completion timestamps. Any recorded Session time
   * is preserved — only `completedAt` is cleared from the task's Sessions, so
   * the task leaves "Completed Today" while its Sub-Sessions remain.
   */
  const reopen = async (id: string) => {
    if (!id) throw new Error("No task");
    setIsReopening(true);
    try {
      const reopenPromise = remoteSource.reopenTask(id);
      updateTask(id, { isCompleted: false });
      store?.delCell(TASK_TABLE_ID, id, "completedAt");
      const sessions = store?.getTable(SESSION_TABLE_ID) ?? {};
      for (const sessionId in sessions) {
        const session = sessions[sessionId];
        if (session.taskId === id && session.completedAt) {
          store?.delCell(SESSION_TABLE_ID, sessionId, "completedAt");
        }
      }
      await reopenPromise;
    } finally {
      setIsReopening(false);
    }
  };

  const recordDistraction = () => {
    if (!activeSessionId) throw new Error("No active session");
    store?.addRow(DISTRACTION_TABLE_ID, {
      sessionId: activeSessionId,
      timestamp: new Date().toISOString(),
    });
    if (activeSubSessionId) {
      const current =
        (store?.getCell(
          SUB_SESSION_TABLE_ID,
          activeSubSessionId,
          "distractionCount",
        ) as number) ?? 0;
      store?.setCell(
        SUB_SESSION_TABLE_ID,
        activeSubSessionId,
        "distractionCount",
        current + 1,
      );
    }
  };

  return {
    activeSessionId,
    activeSubSessionId,
    isTimerPaused,
    isCompleting,
    isReopening,
    start,
    togglePause,
    cancel,
    complete,
    reopen,
    recordDistraction,
  };
}
