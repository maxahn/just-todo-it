import {
  authenticatedPost,
} from "@/features/authentication/util/authenticatedPost";
import { HttpError } from "@/features/authentication/util/authenticatedFetch";
import type { SyncItem } from "@/features/tasks/types";
import { formatTask, todoistDurationToMinutes } from "@/store/util/formatTask";
import type { TaskChangeSet } from "./types";
import type { TaskRemoteSource } from "./TaskRemoteSource";

/** Top-level `POST /api/v1/sync` response (items resource only). */
type SyncResponse = {
  sync_token: string;
  full_sync: boolean;
  items: SyncItem[];
};

/** Sentinel the Todoist Sync API expects for a full (first/recovery) sync. */
const FULL_SYNC_TOKEN = "*";

/**
 * Does this error mean the server rejected the Sync Token (invalid/expired)?
 * Todoist answers an invalid `sync_token` with an HTTP 4xx, surfaced as an
 * {@link HttpError}. A network failure is a plain `fetch` rejection (not an
 * `HttpError`) and must propagate so the caller keeps its last-good state.
 */
function isTokenRejection(error: unknown): boolean {
  return (
    error instanceof HttpError && error.status >= 400 && error.status < 500
  );
}

async function postSync(syncToken: string): Promise<SyncResponse> {
  const body = new URLSearchParams({
    sync_token: syncToken,
    resource_types: JSON.stringify(["items"]),
  }).toString();

  const response = await authenticatedPost<SyncResponse>("/sync", {
    body,
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });

  // authenticatedPost returns undefined only on 204/205, which /sync never
  // sends; guard so the mapper below has a concrete payload.
  if (!response) {
    throw new Error("Empty /sync response");
  }
  return response;
}

function toChangeSet(
  response: SyncResponse,
  isFullSync: boolean,
): TaskChangeSet {
  return {
    changes: response.items.map((item) => ({
      task: formatTask(item),
      isDeleted: item.is_deleted === true,
      estimatedDurationMinutes: todoistDurationToMinutes(item.duration),
    })),
    nextToken: response.sync_token,
    isFullSync,
  };
}

/**
 * Todoist implementation of {@link TaskRemoteSource} over `POST /api/v1/sync`.
 * Pure network + translation: no TinyBase and no token persistence. See ADR
 * 0003.
 */
export const TodoistRemoteSource: TaskRemoteSource = {
  async pullChanges(sinceToken: string | null): Promise<TaskChangeSet> {
    const token = sinceToken ? sinceToken : FULL_SYNC_TOKEN;

    try {
      const response = await postSync(token);
      return toChangeSet(response, response.full_sync === true);
    } catch (error) {
      if (!isTokenRejection(error)) throw error;

      // The server rejected our token — recover transparently with a single
      // full sync and report it as such.
      const recovery = await postSync(FULL_SYNC_TOKEN);
      return toChangeSet(recovery, true);
    }
  },

  async closeTask(id: string): Promise<void> {
    await authenticatedPost(`/tasks/${id}/close`);
  },

  async reopenTask(id: string): Promise<void> {
    await authenticatedPost(`/tasks/${id}/reopen`);
  },

  async updateTaskDuration(id: string, minutes: number | null): Promise<void> {
    const body =
      minutes === null
        ? JSON.stringify({ duration: null })
        : JSON.stringify({ duration: { amount: minutes, unit: "minute" } });
    await authenticatedPost(`/tasks/${id}`, { body });
  },
};
