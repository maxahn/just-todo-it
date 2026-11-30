import { TASK_TABLE_ID } from "@/store";
import { QUERY_ID } from "@/store/queries";
import { compareTasksByDueDateAndPriority } from "@/features/tasks/utils/sortTasks";
import type { Task } from "@/features/tasks/types";
import { useEffect, useMemo } from "react";
import { useQueries, useResultTable } from "tinybase/ui-react";

export function useIncompleteTasksQuery() {
  const queries = useQueries();
  if (!queries)
    throw new Error("Please call within a TinyBaseProvider with queries");
  const queryId = QUERY_ID.incompleteTasks;
  useEffect(() => {
    queries.setQueryDefinition(queryId, TASK_TABLE_ID, ({ select, where }) => {
      select("id");
      select("content");
      select("description");
      select("dueDate");
      select("dueIsRecurring");
      select("dueTimezone");
      select("priority");
      select("url");
      select("createdAt");
      select("projectId");
      select("sectionId");
      select("parentId");
      select("assigneeId");
      select("assignerId");
      where("isCompleted", false);
    });
  }, [queries]);
  return queryId;
}

/**
 * Incomplete task ids ordered by due date then priority, computed at read time
 * from the stored task fields (see `compareTasksByDueDateAndPriority`). The
 * sort runs in JS because `useResultSortedRowIds` can only sort by a single
 * column, which cannot express the due-date + priority ordering. `useResultTable`
 * is reactive, so the list re-sorts whenever task rows change.
 */
export const useSortedIncompleteTasks = () => {
  const queryId = useIncompleteTasksQuery();
  const resultTable = useResultTable(queryId);
  return useMemo(
    () =>
      Object.keys(resultTable).sort((aId, bId) =>
        compareTasksByDueDateAndPriority(
          resultTable[aId] as unknown as Pick<Task, "dueDate" | "priority">,
          resultTable[bId] as unknown as Pick<Task, "dueDate" | "priority">,
        ),
      ),
    [resultTable],
  );
};
