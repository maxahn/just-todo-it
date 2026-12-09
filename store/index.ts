import { createMergeableStore } from "tinybase/mergeable-store";

export const SESSION_TABLE_ID = "sessions";
export const SUB_SESSION_TABLE_ID = "sub_sessions";
export const DISTRACTION_TABLE_ID = "distractions";
export const TASK_TABLE_ID = "tasks";
export const TASK_EXTRA_TABLE_ID = "tasks_extra";
export const SUBTASK_TABLE_ID = "subtasks";

export const store = createMergeableStore(SESSION_TABLE_ID);

store.setValuesSchema({
  activeTaskId: { type: "string", default: "" },
  activeSessionId: { type: "string", default: "" }, // !!!!
  activeSubSessionId: { type: "string", default: "" }, // !!!!
  isTimerPaused: { type: "boolean", default: false }, // should timer be paused
  isSyncing: { type: "boolean", default: false }, // inbound sync in flight (shared across screens)
  syncToken: { type: "string", default: "" }, // incremental-sync cursor; "" means no token yet -> full sync
});

store.setTablesSchema({
  [TASK_TABLE_ID]: {
    id: { type: "string" },
    createdAt: { type: "string" },
    isCompleted: { type: "boolean" },
    completedAt: { type: "string" },
    content: { type: "string" },
    description: { type: "string" },
    dueDate: { type: "string" }, //YYYY-MM-dd
    dueIsRecurring: { type: "boolean" },
    dueString: { type: "string" },
    dueTimezone: { type: "string" },
    deadlineDate: { type: "string" },
    durationAmount: { type: "number" },
    durationUnit: { type: "string" },
    order: { type: "number" },
    priority: { type: "number" },
    projectId: { type: "string" },
    sectionId: { type: "string" },
    url: { type: "string" },
  },
  [TASK_EXTRA_TABLE_ID]: {
    estimatedDuration: { type: "number" }, // in minutes; absent means "no estimate"
    anxietyLevel: { type: "number" },
    difficulty: { type: "number" },
  },
  [SESSION_TABLE_ID]: {
    id: { type: "string" },
    taskId: { type: "string" },
    subtaskId: { type: "string" }, // nullable: absent/empty => a pre-breakdown session
    occurrenceDate: { type: "string" }, // nullable: snapshot of tasks.dueDate at session start; absent => task had no dueDate (ADR 0006)
    completedAt: { type: "string" },
    cancelledAt: { type: "string" },
    estimatedDuration: { type: "number" },
    // start: { type: "string" },
    // end: { type: "string" },
    // distractionCount: { type: "number", default: 0 },
  },
  // Local-only task breakdown children (ADR 0005). No Todoist counterpart, so
  // excluded from sync reconciliation — the full-sync prune in `useSync` must
  // never cascade into these rows.
  [SUBTASK_TABLE_ID]: {
    id: { type: "string" },
    parentTaskId: { type: "string" },
    title: { type: "string" },
    order: { type: "number" },
    estimatedDuration: { type: "number" }, // optional; absent means "no estimate" (same convention as tasks_extra)
    isCompleted: { type: "boolean", default: false },
  },
  [SUB_SESSION_TABLE_ID]: {
    id: { type: "string" },
    sessionId: { type: "string" },
    start: { type: "string" },
    end: { type: "string" },
    distractionCount: { type: "number", default: 0 },
    taskCompleted: { type: "boolean", default: false },
  },
  [DISTRACTION_TABLE_ID]: {
    id: { type: "string" },
    sessionId: { type: "string" },
    timestamp: { type: "string" },
  },
});
