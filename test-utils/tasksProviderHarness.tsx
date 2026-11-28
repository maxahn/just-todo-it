/**
 * Test harness for TasksProvider.
 *
 * - renderTasksProvider(): mounts <TestStoreProvider><TasksProvider> around a
 *   consumer and returns `ctx()` (the latest context value), `store`, `queries`.
 *   Always call `ctx()` again after an `act()`: context methods close over the
 *   render they came from, just as they do for real consumers.
 * - resetTodoistApiMocks(): resets the mocked Todoist API so every call
 *   succeeds. Register it with `beforeEach(resetTodoistApiMocks)`.
 * - seedTask(): adds the shared fixture task (SEEDED_TASK, "task-1") to a store.
 * - The side-effect-free store factory (`createTestStore`, `TestStore`,
 *   `TestStoreProvider`, `testStoreWrapper`) lives in `./testStore` and is
 *   re-exported here.
 *
 * Importing this module mocks the Todoist API boundary (`authenticatedPost`,
 * `syncTasksFromApi`) and silences the provider's render-time console.log.
 * Import it before any production module so the mocks apply.
 *
 *   beforeEach(resetTodoistApiMocks);
 *
 *   const { ctx, store } = await renderTasksProvider();
 *   await act(() => ctx().startTask("t1"));
 *   expect(store.getValue("activeTaskId")).toBe("t1");
 */
import React, { useContext } from "react";
import { act, render } from "@testing-library/react-native";
import type { Store } from "tinybase/store";
import { authenticatedPost } from "@/features/authentication/util/authenticatedPost";
import { syncTasksFromApi } from "@/store/util/syncTasksFromApi";
import { TASK_TABLE_ID } from "@/store";
import {
  TasksContext,
  TasksProvider,
  type TasksContextState,
} from "@/features/tasks/contexts/TasksContext";
import {
  createTestStore,
  TestStoreProvider,
  type TestStore,
} from "./testStore";

jest.mock("@/features/authentication/util/authenticatedPost", () => ({
  authenticatedPost: jest.fn(() => Promise.resolve({})),
}));
jest.mock("@/store/util/syncTasksFromApi", () => ({
  syncTasksFromApi: jest.fn(() => Promise.resolve()),
}));
jest.spyOn(console, "log").mockImplementation(() => {});

export const mockAuthenticatedPost = authenticatedPost as jest.MockedFunction<
  typeof authenticatedPost
>;
export const mockSyncTasksFromApi = syncTasksFromApi as jest.MockedFunction<
  typeof syncTasksFromApi
>;

/** Clears recorded calls and one-off behaviors; every Todoist call succeeds. */
export function resetTodoistApiMocks() {
  mockAuthenticatedPost.mockReset();
  mockAuthenticatedPost.mockResolvedValue({});
}

/** The shared fixture task, not yet completed. */
export const SEEDED_TASK = {
  id: "task-1",
  content: "Write quarterly report",
  isCompleted: false,
} as const;

export function seedTask(store: Store) {
  store.setRow(TASK_TABLE_ID, SEEDED_TASK.id, { ...SEEDED_TASK });
}

export async function renderTasksProvider(
  testStore: TestStore = createTestStore(),
) {
  const { store, queries } = testStore;
  let latest: TasksContextState | undefined;
  function Consumer() {
    latest = useContext(TasksContext);
    return null;
  }
  const result = await render(
    <TestStoreProvider testStore={testStore}>
      <TasksProvider>
        <Consumer />
      </TasksProvider>
    </TestStoreProvider>,
  );
  // Let the mount-time task sync settle so it does not leak into assertions.
  await act(async () => {});
  const ctx = () => {
    if (!latest) throw new Error("TasksProvider consumer did not render");
    return latest;
  };
  return { ...result, store, queries, ctx };
}

export {
  createTestStore,
  TestStoreProvider,
  testStoreWrapper,
  type TestStore,
} from "./testStore";
export { act };
