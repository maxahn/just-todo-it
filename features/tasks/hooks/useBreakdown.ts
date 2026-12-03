import { useStore } from "tinybase/ui-react";
import {
  SESSION_TABLE_ID,
  SUB_SESSION_TABLE_ID,
  SUBTASK_TABLE_ID,
} from "@/store";
import { buildSessionCompletionUpdate } from "@/store/util/backfillSessionCompletionData";
import type { Subtask } from "../types";
import { getFirstIncompleteSubtask } from "../utils/getFirstIncompleteSubtask";
import { useSession } from "./useSession";

/** A subtask draft as supplied to `createBreakdown` (no id/order yet). */
export type SubtaskDraft = {
  title: string;
  estimatedDuration?: number;
};

/**
 * Result of `completeSubtask`. Discriminated on `lastSubtask`:
 * - `false` — an incomplete subtask remained; a new session was started on it
 *   (its id is `nextSubtaskId`).
 * - `true` — the completed subtask was the last incomplete one; the session was
 *   ended and NO new session started. The parent task is NOT auto-completed —
 *   the caller decides what to do (e.g. the "add another?" prompt, ticket 08).
 */
export type CompleteSubtaskResult =
  | { lastSubtask: false; nextSubtaskId: string }
  | { lastSubtask: true };

/**
 * Breakdown module — the primary logic seam for decomposing a task into
 * local-only subtasks (GLOSSARY: "Subtask", "Breakdown"; ADR 0005). A plain
 * hook reading TinyBase directly — no context/provider (ADR 0001), same shape
 * as `useActiveTask`/`useSession`.
 *
 * Owns subtask CRUD and the re-attribution of the active Session onto the first
 * subtask. Session lifecycle itself is NOT duplicated here: new sessions are
 * opened through `useSession().start` and session completion reuses the shared
 * completion-update shape.
 *
 * Full words throughout: `subtask` (a breakdown child), never conflated with
 * `subSession` (a timer segment between pauses).
 */
export function useBreakdown() {
  const store = useStore();
  const session = useSession();

  // --- private store readers -----------------------------------------------
  /** Current active session id, read live (not via stale render closure). */
  const getActiveSessionId = () =>
    (store?.getValue("activeSessionId") as string) || "";
  const getActiveSubSessionId = () =>
    (store?.getValue("activeSubSessionId") as string) || "";

  /** Subtasks of a parent, in `order`, mapped to the `Subtask` type. */
  const readSubtasks = (taskId: string): Subtask[] => {
    if (!store) return [];
    const table = store.getTable(SUBTASK_TABLE_ID);
    const rows: Subtask[] = [];
    for (const id in table) {
      const row = table[id];
      if (row.parentTaskId !== taskId) continue;
      rows.push({
        id,
        parentTaskId: row.parentTaskId as string,
        title: row.title as string,
        order: row.order as number,
        ...(row.estimatedDuration !== undefined
          ? { estimatedDuration: row.estimatedDuration as number }
          : {}),
        isCompleted: Boolean(row.isCompleted),
      });
    }
    return rows.sort((a, b) => a.order - b.order);
  };

  /**
   * End the active Session with completion semantics (the shared completion
   * update: `completedAt`, plus the subtask's estimate snapshot when present)
   * and close its running Sub-Session. Does NOT complete the parent task and
   * does NOT touch the Remote Source — that is the parent-completion path, not
   * this one. No-op when there is no active session.
   */
  const endActiveSession = (subtaskId: string) => {
    if (!store) return;
    const activeSessionId = getActiveSessionId();
    if (!activeSessionId) return;

    const estimatedDuration = store.getCell(
      SUBTASK_TABLE_ID,
      subtaskId,
      "estimatedDuration",
    ) as number | undefined;
    const now = new Date().toISOString();
    store.setPartialRow(
      SESSION_TABLE_ID,
      activeSessionId,
      buildSessionCompletionUpdate(now, estimatedDuration),
    );

    const activeSubSessionId = getActiveSubSessionId();
    if (activeSubSessionId) {
      store.setPartialRow(SUB_SESSION_TABLE_ID, activeSubSessionId, {
        end: now,
      });
      store.setValue("activeSubSessionId", "");
    }
    store.setValue("activeSessionId", "");
  };

  // --- public interface ------------------------------------------------------
  /**
   * Break a task down into subtasks. Rejects fewer than 2. Inserts `subtasks`
   * rows with sequential 0-based `order`. If a Session is active, re-attributes
   * it to the FIRST subtask (sets `subtaskId`) WITHOUT interrupting it — no new
   * session, no `completedAt`/`cancelledAt`. Returns the created subtask ids in
   * order.
   */
  const createBreakdown = (
    taskId: string,
    subtasks: SubtaskDraft[],
  ): string[] => {
    if (!store) throw new Error("No store");
    if (subtasks.length < 2) {
      throw new Error("A breakdown needs at least 2 subtasks");
    }

    const createdIds: string[] = [];
    subtasks.forEach((subtask, index) => {
      const id = store.addRow(SUBTASK_TABLE_ID, {
        parentTaskId: taskId,
        title: subtask.title,
        order: index,
        isCompleted: false,
        ...(subtask.estimatedDuration !== undefined
          ? { estimatedDuration: subtask.estimatedDuration }
          : {}),
      });
      if (!id) throw new Error("Failed to create subtask");
      createdIds.push(id);
    });

    const activeSessionId = getActiveSessionId();
    if (activeSessionId) {
      store.setPartialRow(SESSION_TABLE_ID, activeSessionId, {
        subtaskId: createdIds[0],
      });
    }

    return createdIds;
  };

  /** Append a subtask to a parent with `order` = current max + 1 (0 if none). */
  const addSubtask = (taskId: string, title: string): string => {
    if (!store) throw new Error("No store");
    const existing = readSubtasks(taskId);
    const nextOrder =
      existing.length === 0 ? 0 : existing[existing.length - 1].order + 1;
    const id = store.addRow(SUBTASK_TABLE_ID, {
      parentTaskId: taskId,
      title,
      order: nextOrder,
      isCompleted: false,
    });
    if (!id) throw new Error("Failed to add subtask");
    return id;
  };

  /**
   * Delete a subtask row. Rejects a completed subtask, or one that is the
   * active Session's subtask (you can't delete what you're working on).
   */
  const removeSubtask = (id: string) => {
    if (!store) throw new Error("No store");
    if (!store.hasRow(SUBTASK_TABLE_ID, id)) {
      throw new Error("No such subtask");
    }
    if (store.getCell(SUBTASK_TABLE_ID, id, "isCompleted")) {
      throw new Error("Cannot remove a completed subtask");
    }
    const activeSessionId = getActiveSessionId();
    if (
      activeSessionId &&
      store.getCell(SESSION_TABLE_ID, activeSessionId, "subtaskId") === id
    ) {
      throw new Error("Cannot remove a subtask with an active session");
    }
    store.delRow(SUBTASK_TABLE_ID, id);
  };

  /** Subtasks for the parent, in `order`, with completion state. */
  const getSubtasks = (taskId: string): Subtask[] => readSubtasks(taskId);

  /**
   * Switch the active Session to another subtask: end the current Session (same
   * completion semantics as `completeSubtask`'s advance) and start a fresh
   * Session on `subtaskId`. Unlike `completeSubtask` it marks NOTHING completed
   * — it just re-points the timer when priorities shift (User Story 13). The
   * ending Session's estimate snapshot is taken from the subtask it was
   * attributed to, not the target.
   */
  const switchToSubtask = (subtaskId: string) => {
    if (!store) throw new Error("No store");
    if (!store.hasRow(SUBTASK_TABLE_ID, subtaskId)) {
      throw new Error("No such subtask");
    }
    const parentTaskId = store.getCell(
      SUBTASK_TABLE_ID,
      subtaskId,
      "parentTaskId",
    ) as string;

    const activeSessionId = getActiveSessionId();
    const currentSubtaskId = activeSessionId
      ? (store.getCell(SESSION_TABLE_ID, activeSessionId, "subtaskId") as
          | string
          | undefined)
      : undefined;

    endActiveSession(currentSubtaskId ?? subtaskId);
    session.start(parentTaskId, subtaskId);
  };

  /**
   * Id of the first incomplete subtask of a parent, or `undefined` when the
   * task has no breakdown or every subtask is completed. Thread this into
   * `useSession().start(taskId, subtaskId)` so starting a pre-broken-down task
   * lands the session on the first incomplete subtask (User Story 23). Shared
   * selection logic (`getFirstIncompleteSubtask`) also drives `completeSubtask`
   * auto-advance, so the start path and auto-advance agree.
   */
  const getFirstIncompleteSubtaskId = (taskId: string): string | undefined =>
    getFirstIncompleteSubtask(readSubtasks(taskId))?.id;

  /**
   * Complete a subtask: end the current Session, mark the subtask completed,
   * then either start a new Session on the next incomplete subtask (returns
   * `{ lastSubtask: false, nextSubtaskId }`) or, when it was the last incomplete
   * subtask, leave the session ended and return `{ lastSubtask: true }`. The
   * parent task is NEVER auto-completed here.
   */
  const completeSubtask = (subtaskId: string): CompleteSubtaskResult => {
    if (!store) throw new Error("No store");
    if (!store.hasRow(SUBTASK_TABLE_ID, subtaskId)) {
      throw new Error("No such subtask");
    }
    const parentTaskId = store.getCell(
      SUBTASK_TABLE_ID,
      subtaskId,
      "parentTaskId",
    ) as string;

    endActiveSession(subtaskId);
    store.setPartialRow(SUBTASK_TABLE_ID, subtaskId, { isCompleted: true });

    const next = getFirstIncompleteSubtask(readSubtasks(parentTaskId));
    if (next) {
      session.start(parentTaskId, next.id);
      return { lastSubtask: false, nextSubtaskId: next.id };
    }
    return { lastSubtask: true };
  };

  /**
   * Mark every incomplete subtask of a parent completed — the local
   * bookkeeping for "complete the parent directly while incomplete subtasks
   * remain" (User Story 15). Mark-ONLY: it does NOT end the active Session, does
   * NOT complete the parent task, and does NOT touch the Remote Source. The UI
   * composes it with `useSession().complete(taskId)`, which owns the parent's
   * local completion + remote close. No-op when the task has no breakdown or
   * every subtask is already completed.
   */
  const completeParentWithSubtasks = (taskId: string) => {
    if (!store) throw new Error("No store");
    for (const subtask of readSubtasks(taskId)) {
      if (!subtask.isCompleted) {
        store.setPartialRow(SUBTASK_TABLE_ID, subtask.id, {
          isCompleted: true,
        });
      }
    }
  };

  return {
    createBreakdown,
    addSubtask,
    removeSubtask,
    getSubtasks,
    switchToSubtask,
    getFirstIncompleteSubtaskId,
    completeSubtask,
    completeParentWithSubtasks,
  };
}
