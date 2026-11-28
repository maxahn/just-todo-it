export async function fetchAndSync(
  syncFn: () => Promise<void>,
  setIsSyncing: (v: boolean) => void,
) {
  try {
    setIsSyncing(true);
    await syncFn();
  } finally {
    setIsSyncing(false);
  }
}
