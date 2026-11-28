import { sortByDueDateAndPriority } from "../features/tasks/utils/sortTasks";
import { Priority, TodoistTask } from "../features/tasks/types";
import {
  DUE_TODAY,
  DUE_TOMORROW,
  NO_DUE_DATE,
  NO_DUE_DATE_2,
  NO_DUE_DATE_3,
  PAST_DUE_DATE,
} from "./TEST_TASKS";

// Derive a fixture with its own priority and a unique `content`, so that
// order assertions on `content` can only pass when the order is right.
const withPriorityAndContent = (
  base: TodoistTask,
  priority: Priority,
  content: string,
): TodoistTask => ({ ...base, id: `${base.id}-${content}`, priority, content });

const contents = (tasks: TodoistTask[]) => tasks.map((t) => t.content);

test("order task due today over tomorrow", () => {
  const tasks = [DUE_TOMORROW, DUE_TODAY];
  const sortedTasks = sortByDueDateAndPriority(tasks);
  expect(contents(sortedTasks)).toEqual([
    DUE_TODAY.content,
    DUE_TOMORROW.content,
  ]);
});

test("order task due today over tomorrow and no due date", () => {
  const tasks = [DUE_TOMORROW, NO_DUE_DATE, DUE_TODAY];
  const sortedTasks = sortByDueDateAndPriority(tasks);
  expect(contents(sortedTasks)).toEqual([
    DUE_TODAY.content,
    DUE_TOMORROW.content,
    NO_DUE_DATE.content,
  ]);
});

test("order tasks with due dates over task with no due date", () => {
  const tasks = [
    NO_DUE_DATE,
    DUE_TOMORROW,
    NO_DUE_DATE_2,
    DUE_TODAY,
    NO_DUE_DATE_3,
  ];
  const sortedTasks = sortByDueDateAndPriority(tasks);
  expect(contents(sortedTasks.slice(0, 2))).toEqual([
    DUE_TODAY.content,
    DUE_TOMORROW.content,
  ]);
  // Remaining tasks have no due date: the priority 4 task leads.
  expect(sortedTasks[2].content).toBe(NO_DUE_DATE.content);
  expect(contents(sortedTasks.slice(3)).sort()).toEqual(
    [NO_DUE_DATE_2.content, NO_DUE_DATE_3.content].sort(),
  );
});

test("order tasks with no due date but higher priority", () => {
  const P1 = withPriorityAndContent(NO_DUE_DATE, 4, "No due date, priority 4");
  const P2 = withPriorityAndContent(
    NO_DUE_DATE_3,
    3,
    "No due date, priority 3",
  );
  const P3 = withPriorityAndContent(
    NO_DUE_DATE_2,
    2,
    "No due date, priority 2",
  );
  const P4 = withPriorityAndContent(NO_DUE_DATE, 1, "No due date, priority 1");
  const tasks = [P2, P4, P3, P1];
  const sortedTasks = sortByDueDateAndPriority(tasks);
  expect(contents(sortedTasks)).toEqual([
    P1.content,
    P2.content,
    P3.content,
    P4.content,
  ]);
});

test("order tasks with same due date but higher priority", () => {
  const P1 = withPriorityAndContent(
    DUE_TOMORROW,
    4,
    "Due tomorrow, priority 4",
  );
  const P2 = withPriorityAndContent(
    DUE_TOMORROW,
    3,
    "Due tomorrow, priority 3",
  );
  const P3 = withPriorityAndContent(
    DUE_TOMORROW,
    2,
    "Due tomorrow, priority 2",
  );
  const P4 = withPriorityAndContent(
    DUE_TOMORROW,
    1,
    "Due tomorrow, priority 1",
  );
  const tasks = [P2, P4, P1, P3];
  const sortedTasks = sortByDueDateAndPriority(tasks);
  expect(contents(sortedTasks)).toEqual([
    P1.content,
    P2.content,
    P3.content,
    P4.content,
  ]);
});

test("order larger sample tasks with mixed due dates and priorities", () => {
  const P1 = withPriorityAndContent(DUE_TODAY, 4, "Due today, priority 4");
  const P2 = withPriorityAndContent(
    DUE_TOMORROW,
    4,
    "Due tomorrow, priority 4",
  );
  const P3 = withPriorityAndContent(
    DUE_TOMORROW,
    3,
    "Due tomorrow, priority 3",
  );
  const P4 = withPriorityAndContent(
    DUE_TOMORROW,
    2,
    "Due tomorrow, priority 2",
  );
  const P5 = withPriorityAndContent(
    DUE_TOMORROW,
    1,
    "Due tomorrow, priority 1",
  );
  const P6 = withPriorityAndContent(NO_DUE_DATE, 4, "No due date, priority 4");
  const P7 = withPriorityAndContent(
    NO_DUE_DATE_3,
    3,
    "No due date, priority 3",
  );
  const P8 = withPriorityAndContent(
    NO_DUE_DATE_2,
    2,
    "No due date, priority 2",
  );
  const P9 = withPriorityAndContent(NO_DUE_DATE, 1, "No due date, priority 1");

  const tasks = [P2, P4, P1, P3, P6, P8, P5, P7, P9];
  const sortedTasks = sortByDueDateAndPriority(tasks);
  expect(contents(sortedTasks)).toEqual([
    P1.content,
    P2.content,
    P3.content,
    P4.content,
    P5.content,
    P6.content,
    P7.content,
    P8.content,
    P9.content,
  ]);
});

test("order tasks with past and future due dates", () => {
  const P1 = withPriorityAndContent(PAST_DUE_DATE, 4, "Past due, priority 4");
  const P2 = withPriorityAndContent(DUE_TODAY, 4, "Due today, priority 4");
  const P3 = withPriorityAndContent(
    DUE_TOMORROW,
    3,
    "Due tomorrow, priority 3",
  );

  const tasks = [P2, P1, P3];
  const sortedTasks = sortByDueDateAndPriority(tasks);
  expect(contents(sortedTasks)).toEqual([P1.content, P2.content, P3.content]);
});

test("empty task list sorts to an empty list", () => {
  expect(sortByDueDateAndPriority([])).toEqual([]);
});

test("single task sorts to a list containing only that task", () => {
  expect(sortByDueDateAndPriority([DUE_TODAY])).toEqual([DUE_TODAY]);
});

test("tasks with equal priority and the same due date keep their input order", () => {
  const first = withPriorityAndContent(
    DUE_TOMORROW,
    3,
    "Due tomorrow, priority 3, first",
  );
  const second = withPriorityAndContent(
    DUE_TOMORROW,
    3,
    "Due tomorrow, priority 3, second",
  );
  const third = withPriorityAndContent(
    DUE_TOMORROW,
    3,
    "Due tomorrow, priority 3, third",
  );

  const sortedTasks = sortByDueDateAndPriority([first, second, third]);
  expect(contents(sortedTasks)).toEqual([
    first.content,
    second.content,
    third.content,
  ]);
});

test("tasks with equal priority and no due date keep their input order", () => {
  const first = withPriorityAndContent(
    NO_DUE_DATE,
    2,
    "No due date, priority 2, first",
  );
  const second = withPriorityAndContent(
    NO_DUE_DATE,
    2,
    "No due date, priority 2, second",
  );
  const third = withPriorityAndContent(
    NO_DUE_DATE,
    2,
    "No due date, priority 2, third",
  );

  const sortedTasks = sortByDueDateAndPriority([first, second, third]);
  expect(contents(sortedTasks)).toEqual([
    first.content,
    second.content,
    third.content,
  ]);
});

test("sorting does not mutate the input array", () => {
  const tasks = [DUE_TOMORROW, NO_DUE_DATE, DUE_TODAY];
  const originalOrder = contents(tasks);

  sortByDueDateAndPriority(tasks);

  expect(contents(tasks)).toEqual(originalOrder);
});
