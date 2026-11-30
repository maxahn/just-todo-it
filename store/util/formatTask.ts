import type { SyncItem, Task } from "@/features/tasks/types";

/**
 * Translate a Todoist `/sync` {@link SyncItem} into the local {@link Task} store
 * shape. This is the single translation point for the incremental sync path
 * (`pullChanges`); `is_deleted` is handled by the caller, not here.
 */
export function formatTask(item: SyncItem): Task {
  return {
    id: item.id,
    content: item.content,
    description: item.description,
    isCompleted: item.checked,
    dueDate: item.due?.date,
    dueIsRecurring: item.due?.is_recurring ?? false,
    dueTimezone: item.due?.timezone,
    priority: item.priority,
    url: `https://app.todoist.com/app/task/${item.id}`,
    createdAt: item.added_at,
    projectId: item.project_id,
    sectionId: item.section_id ?? undefined,
    parentId: item.parent_id ?? undefined,
    order: item.child_order,
    assigneeId: item.responsible_uid ?? undefined,
    assignerId: item.assigned_by_uid ?? undefined,
  };
}
