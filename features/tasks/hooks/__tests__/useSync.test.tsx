import { act, renderHook } from "@testing-library/react-native";
import type { Store } from "tinybase/store";
import {
  createTestStore,
  testStoreWrapper,
  type TestStore,
} from "@/test-utils/testStore";
import {
  SESSION_TABLE_ID,
  SUBTASK_TABLE_ID,
  TASK_EXTRA_TABLE_ID,
  TASK_TABLE_ID,
} from "@/store";
import { remoteSource } from "@/features/tasks/remote";
import type { TaskChangeSet } from "@/features/tasks/remote/types";
import type { Task } from "@/features/tasks/types";
import { applyChangeSet, useSync } from "../useSync";

jest.mock("@/features/tasks/remote", () => ({
  remoteSource: {
    pullChanges: jest.fn(),
    closeTask: jest.fn(),
    reopenTask: jest.fn(),
    updateTaskDuration: jest.fn(),
  },
}));

const mockPullChanges = remoteSource.pullChanges as jest.MockedFunction<
  typeof remoteSource.pullChanges
>;

beforeEach(() => {
  jest.clearAllMocks();
});

function makeTask(id: string, overrides: Partial<Task> = {}): Task {
  return {
    id,
    createdAt: "2025-01-01T00:00:00.000Z",
    isCompleted: false,
    content: `Task ${id}`,
    description: "",
    dueIsRecurring: false,
    order: 0,
    priority: 1,
    ...overrides,
  };
}

function changeset(overrides: Partial<TaskChangeSet> = {}): TaskChangeSet {
  return {
    changes: [],
    nextToken: "next-token",
    isFullSync: false,
    ...overrides,
  };
}

async function runSync(testStore: TestStore) {
  const { result } = await renderHook(() => useSync(), {
    wrapper: testStoreWrapper(testStore),
  });
  await act(async () => {
    await result.current.sync();
  });
  return result;
}

test("incremental upsert adds/updates changed rows and leaves untouched rows intact", async () => {
  const testStore = createTestStore();
  const { store } = testStore;
  store.setRow(TASK_TABLE_ID, "keep", makeTask("keep", { content: "Keep me" }));
  store.setRow(TASK_TABLE_ID, "edit", makeTask("edit", { content: "stale" }));

  mockPullChanges.mockResolvedValueOnce(
    changeset({
      changes: [
        { task: makeTask("new", { content: "Brand new" }), isDeleted: false },
        { task: makeTask("edit", { content: "fresh" }), isDeleted: false },
      ],
    }),
  );

  await runSync(testStore);

  expect(store.getCell(TASK_TABLE_ID, "keep", "content")).toBe("Keep me");
  expect(store.getCell(TASK_TABLE_ID, "new", "content")).toBe("Brand new");
  expect(store.getCell(TASK_TABLE_ID, "edit", "content")).toBe("fresh");
});

test("is_deleted removes the tasks row AND the tasks_extra row, but leaves the matching sessions row intact", async () => {
  const testStore = createTestStore();
  const { store } = testStore;
  store.setRow(TASK_TABLE_ID, "del", makeTask("del"));
  store.setRow(TASK_EXTRA_TABLE_ID, "del", { estimatedDuration: 50 });
  store.setRow(SESSION_TABLE_ID, "s1", { id: "s1", taskId: "del" });

  mockPullChanges.mockResolvedValueOnce(
    changeset({ changes: [{ task: makeTask("del"), isDeleted: true }] }),
  );

  await runSync(testStore);

  expect(store.hasRow(TASK_TABLE_ID, "del")).toBe(false);
  expect(store.hasRow(TASK_EXTRA_TABLE_ID, "del")).toBe(false);
  expect(store.getRow(SESSION_TABLE_ID, "s1")).toEqual({
    id: "s1",
    taskId: "del",
  });
});

test("persists nextToken on success", async () => {
  const testStore = createTestStore();
  const { store } = testStore;

  mockPullChanges.mockResolvedValueOnce(changeset({ nextToken: "tok-123" }));

  await runSync(testStore);

  expect(store.getValue("syncToken")).toBe("tok-123");
});

test("passes null to pullChanges when no token is stored, and the stored token otherwise", async () => {
  const testStore = createTestStore();
  const { store } = testStore;

  mockPullChanges.mockResolvedValue(changeset());

  await runSync(testStore);
  expect(mockPullChanges).toHaveBeenLastCalledWith(null);

  store.setValue("syncToken", "stored-abc");
  await runSync(testStore);
  expect(mockPullChanges).toHaveBeenLastCalledWith("stored-abc");
});

test("a thrown pullChanges leaves tasks, tasks_extra, and syncToken unchanged and isSyncing false", async () => {
  const testStore = createTestStore();
  const { store } = testStore;
  store.setRow(TASK_TABLE_ID, "keep", makeTask("keep", { content: "Keep me" }));
  store.setRow(TASK_EXTRA_TABLE_ID, "keep", { estimatedDuration: 42 });
  store.setValue("syncToken", "existing-token");

  mockPullChanges.mockRejectedValueOnce(new Error("Network down"));

  const { result } = await renderHook(() => useSync(), {
    wrapper: testStoreWrapper(testStore),
  });
  await act(async () => {
    await expect(result.current.sync()).rejects.toThrow("Network down");
  });

  expect(store.getRow(TASK_TABLE_ID, "keep")).toMatchObject({
    content: "Keep me",
  });
  expect(store.getRow(TASK_EXTRA_TABLE_ID, "keep")).toEqual({
    estimatedDuration: 42,
  });
  expect(store.getValue("syncToken")).toBe("existing-token");
  expect(store.getValue("isSyncing")).toBe(false);
});

test("a full sync prunes a local task absent from the payload and its tasks_extra, but preserves its sessions row", async () => {
  const testStore = createTestStore();
  const { store } = testStore;
  // A local task the authoritative full-sync payload will NOT mention.
  store.setRow(TASK_TABLE_ID, "gone", makeTask("gone", { content: "Deleted remotely" }));
  store.setRow(TASK_EXTRA_TABLE_ID, "gone", { estimatedDuration: 30 });
  store.setRow(SESSION_TABLE_ID, "s1", { id: "s1", taskId: "gone" });
  // A local task that IS in the payload — must survive.
  store.setRow(TASK_TABLE_ID, "stay", makeTask("stay", { content: "stale" }));

  mockPullChanges.mockResolvedValueOnce(
    changeset({
      isFullSync: true,
      changes: [{ task: makeTask("stay", { content: "fresh" }), isDeleted: false }],
    }),
  );

  await runSync(testStore);

  expect(store.hasRow(TASK_TABLE_ID, "gone")).toBe(false);
  expect(store.hasRow(TASK_EXTRA_TABLE_ID, "gone")).toBe(false);
  expect(store.getRow(SESSION_TABLE_ID, "s1")).toEqual({ id: "s1", taskId: "gone" });
  expect(store.getCell(TASK_TABLE_ID, "stay", "content")).toBe("fresh");
});

test("a full sync that prunes a parent task by absence leaves its local-only subtasks untouched", async () => {
  const testStore = createTestStore();
  const { store } = testStore;
  // A local parent task the authoritative full-sync payload will NOT mention,
  // so the reconcile-by-absence loop prunes it.
  store.setRow(TASK_TABLE_ID, "parent", makeTask("parent"));
  // Its local-only subtasks have no Todoist counterpart and must survive the
  // prune — subtasks are excluded from sync reconciliation (ADR 0005).
  const subtask = {
    id: "st1",
    parentTaskId: "parent",
    title: "Part 1",
    order: 0,
    isCompleted: false,
  };
  store.setRow(SUBTASK_TABLE_ID, "st1", subtask);

  mockPullChanges.mockResolvedValueOnce(
    changeset({ isFullSync: true, changes: [] }),
  );

  await runSync(testStore);

  expect(store.hasRow(TASK_TABLE_ID, "parent")).toBe(false);
  expect(store.hasRow(SUBTASK_TABLE_ID, "st1")).toBe(true);
  expect(store.getRow(SUBTASK_TABLE_ID, "st1")).toEqual(subtask);
});

test("a full sync of a genuinely empty account empties the tasks table", async () => {
  const testStore = createTestStore();
  const { store } = testStore;
  store.setRow(TASK_TABLE_ID, "a", makeTask("a"));
  store.setRow(TASK_TABLE_ID, "b", makeTask("b"));

  mockPullChanges.mockResolvedValueOnce(
    changeset({ isFullSync: true, changes: [] }),
  );

  await runSync(testStore);

  expect(store.getRowIds(TASK_TABLE_ID)).toEqual([]);
});

test("an incremental sync KEEPS local tasks absent from the partial payload", async () => {
  const testStore = createTestStore();
  const { store } = testStore;
  store.setRow(TASK_TABLE_ID, "untouched", makeTask("untouched", { content: "Keep me" }));

  mockPullChanges.mockResolvedValueOnce(
    changeset({
      isFullSync: false,
      changes: [{ task: makeTask("new", { content: "Brand new" }), isDeleted: false }],
    }),
  );

  await runSync(testStore);

  // Absence-based deletion must NEVER happen on an incremental sync.
  expect(store.getCell(TASK_TABLE_ID, "untouched", "content")).toBe("Keep me");
  expect(store.getCell(TASK_TABLE_ID, "new", "content")).toBe("Brand new");
});

test("a numeric estimatedDurationMinutes writes tasks_extra.estimatedDuration", async () => {
  const testStore = createTestStore();
  const { store } = testStore;

  mockPullChanges.mockResolvedValueOnce(
    changeset({
      changes: [
        {
          task: makeTask("t1"),
          isDeleted: false,
          estimatedDurationMinutes: 15,
        },
      ],
    }),
  );

  await runSync(testStore);

  expect(store.getCell(TASK_EXTRA_TABLE_ID, "t1", "estimatedDuration")).toBe(15);
});

test("a null estimatedDurationMinutes does not clear an existing local estimate", async () => {
  const testStore = createTestStore();
  const { store } = testStore;
  store.setRow(TASK_EXTRA_TABLE_ID, "t1", {
    estimatedDuration: 50,
    anxietyLevel: 3,
  });

  mockPullChanges.mockResolvedValueOnce(
    changeset({
      changes: [
        {
          task: makeTask("t1"),
          isDeleted: false,
          estimatedDurationMinutes: null,
        },
      ],
    }),
  );

  await runSync(testStore);

  expect(store.getCell(TASK_EXTRA_TABLE_ID, "t1", "estimatedDuration")).toBe(50);
  expect(store.getCell(TASK_EXTRA_TABLE_ID, "t1", "anxietyLevel")).toBe(3);
});

test("sync does not overwrite an existing local estimatedDuration with a different remote value", async () => {
  const testStore = createTestStore();
  const { store } = testStore;
  store.setRow(TASK_EXTRA_TABLE_ID, "t1", { estimatedDuration: 30 });

  mockPullChanges.mockResolvedValueOnce(
    changeset({
      changes: [
        {
          task: makeTask("t1"),
          isDeleted: false,
          estimatedDurationMinutes: 15,
        },
      ],
    }),
  );

  await runSync(testStore);

  expect(store.getCell(TASK_EXTRA_TABLE_ID, "t1", "estimatedDuration")).toBe(30);
});

test("an undefined estimatedDurationMinutes leaves an existing estimate untouched", async () => {
  const testStore = createTestStore();
  const { store } = testStore;
  store.setRow(TASK_EXTRA_TABLE_ID, "t1", { estimatedDuration: 42 });

  mockPullChanges.mockResolvedValueOnce(
    changeset({
      changes: [
        {
          task: makeTask("t1"),
          isDeleted: false,
          estimatedDurationMinutes: undefined,
        },
      ],
    }),
  );

  await runSync(testStore);

  expect(store.getCell(TASK_EXTRA_TABLE_ID, "t1", "estimatedDuration")).toBe(42);
});

test("applyChangeSet never calls setTable (upsert-only merge, no whole-table replace)", () => {
  // Pure test against a plain store (no Provider). TinyBase methods are
  // closures that capture the store and ignore `this`, so a child object that
  // shadows setTable records the forbidden call while every other method
  // resolves up the prototype chain to the real store.
  const real = createTestStore().store;
  const setTableCalls: unknown[][] = [];
  const spiedStore: Store = Object.create(real);
  spiedStore.setTable = (...args: Parameters<Store["setTable"]>) => {
    setTableCalls.push(args);
    return real.setTable(...args);
  };

  applyChangeSet(
    spiedStore,
    changeset({
      changes: [
        { task: makeTask("a"), isDeleted: false },
        { task: makeTask("b"), isDeleted: true },
      ],
    }),
  );

  expect(setTableCalls).toEqual([]);
  // Sanity: the merge still happened through row-level writes.
  expect(real.hasRow(TASK_TABLE_ID, "a")).toBe(true);
  expect(real.hasRow(TASK_TABLE_ID, "b")).toBe(false);
  expect(real.getValue("syncToken")).toBe("next-token");
});
