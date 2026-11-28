# BUG: isSyncing state never set to true

Status: ready-for-agent
Severity: low
Found: 2026-11-27 (architecture review)

## Location

`features/tasks/contexts/TasksContext.tsx:79`

## Description

`handleFetchAndSyncTasks` has a `finally` block that sets `setIsSyncing(false)`, but `setIsSyncing(true)` is never called before the `try` block. The `isSyncing` flag is always `false`, so any UI that depends on it (e.g., showing a loading indicator during sync) never activates.

## Reproduction

1. Trigger a task sync (pull-to-refresh or initial load)
2. `isSyncing` remains `false` throughout — no loading indicator appears

## Fix

Add `setIsSyncing(true)` before the `try` block:

```typescript
const handleFetchAndSyncTasks = async () => {
  setIsSyncing(true);
  try {
    await syncTasksFromApi();
  } finally {
    setIsSyncing(false);
  }
};
```

## Comments
