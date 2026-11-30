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
