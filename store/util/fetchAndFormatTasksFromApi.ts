import { authenticatedFetch } from "@/features/authentication/util/authenticatedFetch";
import type { Task, TodoistTask } from "@/features/tasks/types";
import { Row, Table } from "tinybase/store";

type PaginatedResponse<T> = {
  results: T[];
  next_cursor: string | null;
};

function formatTask(task: TodoistTask): Task {
  return {
    id: task.id,
    content: task.content,
    description: task.description,
    isCompleted: task.checked,
    dueDate: task.due?.date,
    dueIsRecurring: task.due?.is_recurring ?? false,
    dueTimezone: task.due?.timezone,
    priority: task.priority,
    url: `https://app.todoist.com/app/task/${task.id}`,
    createdAt: task.created_at,
    projectId: task.project_id,
    sectionId: task.section_id ?? undefined,
    parentId: task.parent_id ?? undefined,
    order: task.order,
    assigneeId: task.assignee_id ?? undefined,
    assignerId: task.assigner_id ?? undefined,
  };
}

async function fetchAllTasks(): Promise<TodoistTask[]> {
  const allTasks: TodoistTask[] = [];
  let cursor: string | null = null;

  do {
    const params = new URLSearchParams({ limit: "200" });
    if (cursor) params.set("cursor", cursor);

    const response = await authenticatedFetch<PaginatedResponse<TodoistTask>>(
      `/tasks?${params}`,
    );
    if (!response) break;

    allTasks.push(...response.results);
    cursor = response.next_cursor;
  } while (cursor);

  return allTasks;
}

export async function fetchAndFormatTasksFromApi(
  sort?: (tasks: TodoistTask[]) => TodoistTask[],
) {
  const tasks = await fetchAllTasks();
  const sortedTasks = sort ? sort(tasks) : tasks;
  const rows: Table = sortedTasks.reduce((acc, task, index) => {
    const formattedTask = formatTask(task);
    acc[formattedTask.id] = formattedTask as Row;
    acc[formattedTask.id].order = index;
    return acc;
  }, {} as Table);
  return rows;
}
