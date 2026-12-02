import type { TaskChangeSet } from "./types";

/**
 * Abstract backend that tasks are fetched from and completions are pushed to.
 * Todoist is the only implementation today, but the app depends on this
 * interface, not on Todoist directly, so another provider (or a self-hosted
 * backend) can be substituted later. See ADR 0002, ADR 0003 and the GLOSSARY
 * "Remote Source" entry.
 */
export interface TaskRemoteSource {
  /**
   * Inbound incremental pull. Given the last persisted Sync Token (or `null`
   * for a full sync), returns the task changes since that token, the next
   * token to persist, and whether the payload is a full snapshot. Network and
   * translation only — no local store or token persistence. See ADR 0003.
   */
  pullChanges(sinceToken: string | null): Promise<TaskChangeSet>;

  /** Outbound completion: close/complete the task in the remote source. */
  closeTask(id: string): Promise<void>;

  /** Outbound reversal: reopen a previously closed task in the remote source. */
  reopenTask(id: string): Promise<void>;

  /**
   * Outbound write-back: set the task's native duration (in minutes) in the
   * remote source, or clear it with `null`. The app only stores minutes, so
   * the unit written is always "minute". See ADR 0004 and the spec's
   * write-back section.
   */
  updateTaskDuration(id: string, minutes: number | null): Promise<void>;
}
