export type Priority = 1 | 2 | 3 | 4;

/**
 * Todoist `due` object, shared by the REST {@link TodoistTask} and the `/sync`
 * {@link SyncItem} (their wire shapes are identical).
 */
export type TodoistDue = {
  date: string; // "2016-09-01",
  is_recurring: boolean;
  datetime?: string; // "2016-09-01T12:00:00.000000Z",
  string?: string; // "tomorrow at 12",
  timezone?: string;
};

/**
 * Todoist `deadline` object, shared by the REST {@link TodoistTask} and the
 * `/sync` {@link SyncItem} (their wire shapes are identical).
 */
export type TodoistDeadline = {
  date: string; // "2016-09-04"
  lang: string;
};

export type TodoistTask = {
  id: string;
  creator_id: string;
  created_at: string; // ISO
  assignee_id: string | null;
  assigner_id: string | null;
  checked: boolean;
  content: string;
  description: string;
  due: TodoistDue | null;
  deadline: TodoistDeadline | null;
  // NOTE: Whilst duration exists in the Todoist API, it is not used in the app
  // Instead we use estimatedDuration in the TaskExtra table
  // duration: {
  //   amount: number;
  //   unit: "minute" | "day"; // "minute"
  // } | null;
  labels: string[]; // ["Food", "Shopping"],
  order: number;
  priority: Priority;
  project_id: string;
  section_id: string | null;
  parent_id: string | null;
};

/**
 * A single `items[]` entry from Todoist's `POST /api/v1/sync` response.
 *
 * The `/sync` item shape diverges from the REST {@link TodoistTask}: it carries
 * `added_at` (not `created_at`), `child_order` (not `order`), plus `is_deleted`
 * and `completed_at`. {@link formatTask} maps this shape into a {@link Task}.
 */
export type SyncItem = {
  id: string;
  content: string;
  description: string;
  checked: boolean;
  completed_at: string | null;
  is_deleted: boolean;
  added_at: string; // ISO — the /sync analogue of created_at
  child_order: number; // the /sync analogue of order
  due: TodoistDue | null;
  deadline: TodoistDeadline | null;
  duration?: { amount: number; unit: "minute" | "day" } | null;
  labels?: string[];
  priority: Priority;
  project_id: string;
  section_id: string | null;
  parent_id: string | null;
  responsible_uid?: string | null; // the /sync analogue of assignee_id
  assigned_by_uid?: string | null; // the /sync analogue of assigner_id
};

export type Task = {
  id: string;
  createdAt: string;
  isCompleted: boolean;
  completedAt?: string;
  content: string;
  description: string;
  dueDate?: string; //YYYY-MM-dd
  dueIsRecurring: boolean;
  dueString?: string;
  dueTimezone?: string;
  deadlineDate?: string;
  deadlineLang?: string;
  // durationAmount?: number;
  // durationUnit?: "minute" | "day";
  order: number;
  priority: Priority;
  projectId?: string;
  sectionId?: string;
  parentId?: string;
  url?: string;
  assigneeId?: string;
  assignerId?: string;
};

export type TaskExtra = {
  estimatedDuration?: number; // in minutes; absent means "no estimate"
  anxietyLevel: number;
  difficulty: number;
};

export type TaskExtraUpdate = Partial<TaskExtra>;

export type TaskUpdate = Partial<Omit<Task, "id" | "createdAt">>;

export type Session = {
  id: string;
  taskId: string;
  subtaskId?: string; // set when the session is attributed to a breakdown subtask; absent for pre-breakdown sessions
  completedAt?: string;
  estimatedDuration?: number;
  occurrenceDate?: string; // snapshot of tasks.dueDate at session start (ADR 0006)
  // start: string;
  // end?: string;
  // taskCompleted?: boolean;
};

/**
 * A local-only child of a task, created when the user breaks a task down into
 * smaller pieces (ADR 0005). Not synced to Todoist and distinct from Todoist's
 * native sub-tasks (via `parentId`). Mirrors the `subtasks` store row shape.
 */
export type Subtask = {
  id: string;
  parentTaskId: string;
  title: string;
  order: number;
  estimatedDuration?: number; // in minutes; absent means "no estimate"
  isCompleted: boolean;
};

export type SubSession = {
  sessionId: string;
  distractionCount: number;
  start: string;
  end?: string;
  taskCompleted?: boolean;
};
