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
