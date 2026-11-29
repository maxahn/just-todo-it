import type { Table } from "tinybase/store";
import { authenticatedPost } from "@/features/authentication/util/authenticatedPost";
import { fetchAndFormatTasksFromApi } from "@/store/util/fetchAndFormatTasksFromApi";
import { sortByDueDateAndPriority } from "@/features/tasks/utils/sortTasks";
import type { TaskRemoteSource } from "./TaskRemoteSource";

/**
 * Todoist implementation of {@link TaskRemoteSource}. Wraps the existing
 * fetch-and-format and completion calls with no behavior change.
 */
export const TodoistRemoteSource: TaskRemoteSource = {
  async fetchTasks(): Promise<Table> {
    return fetchAndFormatTasksFromApi(sortByDueDateAndPriority);
  },

  async closeTask(id: string): Promise<void> {
    await authenticatedPost(`/tasks/${id}/close`);
  },
};
