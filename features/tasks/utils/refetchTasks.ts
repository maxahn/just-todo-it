export async function refetchTasks(
  syncFn: () => Promise<void>,
  initFn?: () => void,
) {
  await syncFn();
  initFn?.();
}
