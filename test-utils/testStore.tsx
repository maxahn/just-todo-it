/**
 * Side-effect-free TinyBase test store. Importing this module installs no
 * mocks, so it suits tests of store hooks that need no Todoist API boundary.
 *
 * - createTestStore(): fresh in-memory store (same schemas as the app store in
 *   `@/store`) plus a Queries instance bound to it.
 * - TestStoreProvider / testStoreWrapper(): mount a TestStore as the TinyBase
 *   Provider, as a component or as a `renderHook` wrapper.
 *
 *   const testStore = createTestStore();
 *   renderHook(() => useSomething(), { wrapper: testStoreWrapper(testStore) });
 */
import React from "react";
import { createStore, type Store } from "tinybase/store";
import { createQueries, type Queries } from "tinybase/queries";
import { Provider as TinyBaseProvider } from "tinybase/ui-react";
import { store as appStore } from "@/store";

export type TestStore = { store: Store; queries: Queries };

export function createTestStore(): TestStore {
  const store = createStore()
    .setTablesSchema(JSON.parse(appStore.getTablesSchemaJson()))
    .setValuesSchema(JSON.parse(appStore.getValuesSchemaJson()));
  return { store, queries: createQueries(store) };
}

export function TestStoreProvider({
  testStore,
  children,
}: {
  testStore: TestStore;
  children: React.ReactNode;
}) {
  return (
    <TinyBaseProvider store={testStore.store} queries={testStore.queries}>
      {children}
    </TinyBaseProvider>
  );
}

export function testStoreWrapper(testStore: TestStore) {
  return function TestStoreWrapper({
    children,
  }: {
    children: React.ReactNode;
  }) {
    return (
      <TestStoreProvider testStore={testStore}>{children}</TestStoreProvider>
    );
  };
}
