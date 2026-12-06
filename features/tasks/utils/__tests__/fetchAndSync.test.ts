import { fetchAndSync } from "../fetchAndSync";

// BUG #06: setIsSyncing(true) is never called, and syncFn is not awaited.
// See .scratch/bugs/issues/06-is-syncing-never-true.md

test("bug #06: calls setIsSyncing(true) before sync", async () => {
  const setIsSyncing = jest.fn();
  const syncFn = jest.fn(() => Promise.resolve());

  await fetchAndSync(syncFn, setIsSyncing);

  expect(setIsSyncing).toHaveBeenCalledWith(true);
});

test("bug #06: sync completes before fetchAndSync returns", async () => {
  let syncDone = false;
  const setIsSyncing = jest.fn();
  const syncFn = jest.fn(
    () =>
      new Promise<void>((resolve) => {
        setImmediate(() => {
          syncDone = true;
          resolve();
        });
      }),
  );

  await fetchAndSync(syncFn, setIsSyncing);
  expect(syncDone).toBe(true);
});

// The offline invariant depends on this: if a sync fails, the flag must still
// return to false (the `finally`), or every screen stays stuck "syncing"
// forever after one failed pull. The failure itself must still propagate.
test("clears the syncing flag and rethrows when the sync fails", async () => {
  const setIsSyncing = jest.fn();
  const syncFn = jest.fn(() => Promise.reject(new Error("offline")));

  await expect(fetchAndSync(syncFn, setIsSyncing)).rejects.toThrow("offline");

  expect(setIsSyncing).toHaveBeenNthCalledWith(1, true);
  expect(setIsSyncing).toHaveBeenLastCalledWith(false);
});
