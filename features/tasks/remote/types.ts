import type { Task } from "@/features/tasks/types";

/**
 * A single inbound change to a task from the Remote Source.
 *
 * `isDeleted` distinguishes an upsert (the task should be written to the local
 * store) from a deletion (the task, and its `tasks_extra` row, should be
 * removed locally). See ADR 0003.
 */
export type TaskChange = {
  task: Task;
  isDeleted: boolean;
  /**
   * The task's estimated duration in whole minutes, as pulled from Todoist.
   * Three states:
   * - a `number` sets the local estimate to that value;
   * - `null` clears the local estimate (Todoist has no duration);
   * - `undefined` leaves the existing local estimate untouched (only
   *   hand-built changes are `undefined`; `/sync`-derived changes always set
   *   a `number` or `null`).
   */
  estimatedDurationMinutes?: number | null;
};

/**
 * The result of pulling incremental changes from the Remote Source.
 *
 * - `changes` — the tasks that were upserted or deleted since the last token.
 * - `nextToken` — the Sync Token to persist and send on the next pull.
 * - `isFullSync` — true when the payload is a complete snapshot (e.g. the
 *   first pull or a server-forced recovery), which drives reconcile-by-absence.
 */
export type TaskChangeSet = {
  changes: TaskChange[];
  nextToken: string;
  isFullSync: boolean;
};
