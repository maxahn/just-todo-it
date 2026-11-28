/**
 * Test harness for TasksProvider and the store query hooks.
 *
 * - createTestStore(): fresh in-memory TinyBase store (same schemas as the app
 *   store in `@/store`) plus a Queries instance bound to it.
 * - renderTasksProvider(): mounts <TinyBaseProvider><TasksProvider> around a
 *   consumer and returns `ctx()` (the latest context value), `store`, `queries`.
 *   Always call `ctx()` again after an `act()`: context methods close over the
 *   render they came from, just as they do for real consumers.
 *
 * Importing this module mocks the Todoist API boundary (`authenticatedPost`,
 * `syncTasksFromApi`) and silences the provider's render-time console.log.
 * Import it before any production module so the mocks apply.
 *
 *   const h = await renderTasksProvider();
 *   await act(() => h.ctx().startTask("t1"));
 *   expect(h.store.getValue("activeTaskId")).toBe("t1");
 */
import React, { useContext } from "react";
import { act, render } from "@testing-library/react-native";
import { createStore, type Store } from "tinybase/store";
import { createQueries, type Queries } from "tinybase/queries";
import { Provider as TinyBaseProvider } from "tinybase/ui-react";
import { authenticatedPost } from "@/features/authentication/util/authenticatedPost";
import { syncTasksFromApi } from "@/store/util/syncTasksFromApi";
import { store as appStore } from "@/store";
import {
  TasksContext,
  TasksProvider,
  type TasksContextState,
} from "@/features/tasks/contexts/TasksContext";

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

export function createTestStore(): { store: Store; queries: Queries } {
  const store = createStore()
    .setTablesSchema(JSON.parse(appStore.getTablesSchemaJson()))
    .setValuesSchema(JSON.parse(appStore.getValuesSchemaJson()));
  return { store, queries: createQueries(store) };
}

export async function renderTasksProvider(
  testStore: { store: Store; queries: Queries } = createTestStore(),
) {
  const { store, queries } = testStore;
  let latest: TasksContextState | undefined;
  function Consumer() {
    latest = useContext(TasksContext);
    return null;
  }
  const result = await render(
    <TinyBaseProvider store={store} queries={queries}>
      <TasksProvider>
        <Consumer />
      </TasksProvider>
    </TinyBaseProvider>,
  );
  // Let the mount-time task sync settle so it does not leak into assertions.
  await act(async () => {});
  const ctx = () => {
    if (!latest) throw new Error("TasksProvider consumer did not render");
    return latest;
  };
  return { ...result, store, queries, ctx };
}

export { act };
