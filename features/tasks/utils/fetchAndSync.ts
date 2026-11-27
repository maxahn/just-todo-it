export async function fetchAndSync(
  syncFn: () => Promise<void>,
  setIsSyncing: (v: boolean) => void,
) {
  try {
    syncFn();
  } finally {
    setIsSyncing(false);
  }
}
