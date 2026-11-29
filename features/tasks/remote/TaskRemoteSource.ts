import type { Table } from "tinybase/store";

/**
 * Abstract backend that tasks are fetched from and completions are pushed to.
 * Todoist is the only implementation today, but the app depends on this
 * interface, not on Todoist directly, so another provider (or a self-hosted
 * backend) can be substituted later. See ADR 0002 and the GLOSSARY "Remote
 * Source" entry.
 */
export interface TaskRemoteSource {
  /**
   * Inbound fetch. Returns a TinyBase `Table` of formatted, sorted tasks
   * (rows keyed by task id) ready to replace the local `tasks` table.
   */
  fetchTasks(): Promise<Table>;

  /** Outbound completion: close/complete the task in the remote source. */
  closeTask(id: string): Promise<void>;
}
