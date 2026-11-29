import { syncTasksFromApi } from "@/store/util/syncTasksFromApi";
import { fetchAndSync } from "../utils/fetchAndSync";
import { createContext, ProviderProps, useEffect, useState } from "react";
import { useStore, useValue } from "tinybase/ui-react";
import {
  SESSION_TABLE_ID,
  SUB_SESSION_TABLE_ID,
  TASK_EXTRA_TABLE_ID,
  TASK_TABLE_ID,
} from "@/store";
import { authenticatedPost } from "@/features/authentication/util/authenticatedPost";
import type { TaskExtraUpdate, TaskUpdate } from "../types";
import {
  useDeleteIncompleteSubSessions,
  useDeleteSubSessions,
} from "@/store/hooks/queries/useActiveSessionsQuery";

export interface TasksContextState {
  activeTaskId: string;
  activeSessionId: string;
  activeSubSessionId: string;
  isTimerPaused: boolean;
  setActiveTaskId: (id: string) => void;
  setActiveSessionId: (id: string) => void;
  setActiveSubSessionId: (id: string) => void;
  setIsTimerPaused: (paused: boolean) => void;
  updateTask: (id: string, update: TaskUpdate) => void;
  updateTaskExtra: (id: string, update: TaskExtraUpdate) => void;
  completeTask: (id: string) => Promise<void>;
  startSession: (taskId: string) => void;
  startTask: (taskId: string) => void;
  cancelSession: () => void;
  finishSession: () => void;
  getIsActive: () => boolean;
  toggleIsTaskPaused: () => void;
  getTotalSessionsDuration: () => number;
  removeSession: (index: number) => void;
  handleFetchAndSyncTasks: () => Promise<void>;
  isSyncing: boolean;
  isCompleting: boolean;
}

export const TasksContext = createContext<TasksContextState>({
  activeTaskId: "",
  activeSessionId: "",
  activeSubSessionId: "",
  isTimerPaused: false,
  setActiveTaskId: () => {},
  setActiveSessionId: () => {},
  setActiveSubSessionId: () => {},
  setIsTimerPaused: () => {},
  updateTask: () => {},
  updateTaskExtra: () => {},
  startSession: () => {},
  startTask: () => {},
  completeTask: async () => {},
  cancelSession: () => {},
  finishSession: () => {},
  getIsActive: () => false,
  toggleIsTaskPaused: () => {},
  getTotalSessionsDuration: () => 0,
  removeSession: () => {},
  handleFetchAndSyncTasks: async () => {},
  isSyncing: false,
  isCompleting: false,
});

export function TasksProvider(
  props: Omit<ProviderProps<TasksContextState>, "value">,
) {
  const [isSyncing, setIsSyncing] = useState(false);
  const store = useStore();
  const activeTaskId = useValue("activeTaskId") as string;
  const isTimerPaused = useValue("isTimerPaused") as boolean;
  const activeSessionId = useValue("activeSessionId") as string;
  const activeSubSessionId = useValue("activeSubSessionId") as string;
  const [isCompleting, setIsCompleting] = useState(false);
  const deleteSubSessions = useDeleteSubSessions(activeSessionId);
  const deleteIncompleteSubSessions =
    useDeleteIncompleteSubSessions(activeSessionId);
  // const tasksTable = useTable(TASK_TABLE_ID)

  const handleFetchAndSyncTasks = () =>
    fetchAndSync(() => syncTasksFromApi(store!), setIsSyncing);

  const setActiveTaskId = (id: string) => {
    store?.setValue("activeTaskId", id);
  };

  const setActiveSessionId = (id: string) => {
    store?.setValue("activeSessionId", id);
  };

  const setIsTimerPaused = (paused: boolean) => {
    store?.setValue("isTimerPaused", paused);
  };

  const setActiveSubSessionId = (id: string) => {
    store?.setValue("activeSubSessionId", id);
  };

  const updateTask = (id: string, update: TaskUpdate) => {
    store?.setPartialRow(TASK_TABLE_ID, id, update);
  };

  const updateTaskExtra = (id: string, update: TaskExtraUpdate) => {
    store?.setPartialRow(TASK_EXTRA_TABLE_ID, id, update);
  };

  const startSession = (taskId: string) => {
    const sessionId = store?.addRow(SESSION_TABLE_ID, {
      taskId,
    });
    if (!sessionId) throw new Error("Failed to start session");
    setActiveSessionId(sessionId);
    startSubSession(sessionId);
    return sessionId;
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

  const finishSession = () => {
    if (!activeSessionId) throw new Error("No active session");
    if (!activeSubSessionId) throw new Error("No active sub session");
    setActiveSessionId("");
    finishSubSession();
  };

  const finishSubSession = () => {
    if (!activeSubSessionId) throw new Error("No active sub session");
    store?.setPartialRow(SUB_SESSION_TABLE_ID, activeSubSessionId, {
      end: new Date().toISOString(),
    });
    setActiveSubSessionId("");
  };

  const startTask = (taskId: string) => {
    setActiveTaskId(taskId);
    startSession(taskId);
  };

  const completeTask = async (id: string) => {
    if (!id) throw new Error("No active task");
    setIsCompleting(true);
    try {
      const completeTaskPromise = authenticatedPost(`/tasks/${id}/close`);
      updateTask(id, { isCompleted: true });
      if (activeSessionId) {
        store?.setPartialRow(SESSION_TABLE_ID, activeSessionId, {
          completedAt: new Date().toISOString(),
          estimatedDuration:
            (store?.getCell(TASK_EXTRA_TABLE_ID, id, "estimatedDuration") as number | undefined) ?? 25,
        });
        if (activeSubSessionId) {
          finishSession();
        } else {
          // Timer was paused — no running sub-session to finish, just clear the session
          setActiveSessionId("");
          setIsTimerPaused(false);
        }
      }
      setActiveTaskId("");
      await completeTaskPromise;
    } finally {
      setIsCompleting(false);
    }
  };

  const cancelSession = () => {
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

  const toggleIsTaskPaused = () => {
    if (!activeSessionId) throw new Error("No active session");
    if (isTimerPaused) {
      // startSession(taskId);
      startSubSession(activeSessionId);
      setIsTimerPaused(false);
      return;
    }
    finishSubSession();
    setIsTimerPaused(true);
  };

  useEffect(() => {
    handleFetchAndSyncTasks();
  }, [store]);

  return (
    <TasksContext.Provider
      value={{
        isSyncing,
        isCompleting,
        activeTaskId,
        activeSessionId,
        activeSubSessionId,
        isTimerPaused,
        setActiveSessionId,
        setIsTimerPaused,
        setActiveTaskId,
        setActiveSubSessionId,
        updateTask,
        updateTaskExtra,
        startTask,
        completeTask,
        startSession,
        cancelSession,
        finishSession,
        getIsActive: () => false,
        toggleIsTaskPaused,
        getTotalSessionsDuration: () => 0,
        removeSession: () => {},
        handleFetchAndSyncTasks,
      }}
      {...props}
    />
  );
}
