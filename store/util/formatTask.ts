import type { SyncItem, Task, TodoistTask } from "@/features/tasks/types";

/**
 * Translate a remote task into the local {@link Task} store shape.
 *
 * Tolerant of BOTH wire shapes: the REST {@link TodoistTask} (`created_at`,
 * `order`, `assignee_id`/`assigner_id`) and the `/sync` {@link SyncItem}
 * (`added_at`, `child_order`, `responsible_uid`/`assigned_by_uid`), so the
 * legacy fetch path and the incremental `pullChanges` path can share it.
 */
export function formatTask(task: TodoistTask | SyncItem): Task {
  const createdAt = "created_at" in task ? task.created_at : task.added_at;
  const order = "order" in task ? task.order : task.child_order;
  const assigneeId =
    "assignee_id" in task ? task.assignee_id : task.responsible_uid;
  const assignerId =
    "assigner_id" in task ? task.assigner_id : task.assigned_by_uid;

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
    createdAt,
    projectId: task.project_id,
    sectionId: task.section_id ?? undefined,
    parentId: task.parent_id ?? undefined,
    order,
    assigneeId: assigneeId ?? undefined,
    assignerId: assignerId ?? undefined,
  };
}
