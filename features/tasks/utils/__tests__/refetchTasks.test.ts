import { refetchTasks } from "../refetchTasks";

// BUG #03: syncFn is awaited as a value, not invoked — missing ().
// See .scratch/bugs/issues/03-missing-parens-on-function-call.md

test("bug #03: calls the sync function", async () => {
  const syncFn = jest.fn(() => Promise.resolve());
  const initFn = jest.fn();

  await refetchTasks(syncFn, initFn);

  expect(syncFn).toHaveBeenCalledTimes(1);
});

test("calls initFn after sync", async () => {
  const syncFn = jest.fn(() => Promise.resolve());
  const initFn = jest.fn();

  await refetchTasks(syncFn, initFn);

  expect(initFn).toHaveBeenCalledTimes(1);
});
