Status: ready-for-agent

# Preserve completed sub-sessions when cancelling a session

## Problem

When a user cancels a session, `cancelSession()` in `TasksContext.tsx` deletes **all** sub-sessions for that session via `deleteSubSessions()`. This discards completed sub-sessions (ones with both `start` and `end` set) that represent real work the user already did.

## Expected behavior

- The **active (incomplete) sub-session** (no `end` timestamp) should be deleted — the user didn't finish that segment.
- **Completed sub-sessions** (have both `start` and `end`) should be preserved and remain associated with the task, since they represent actual work done.

## Current code

`features/tasks/contexts/TasksContext.tsx` lines 160–166:

```ts
const cancelSession = () => {
  if (!activeSessionId) throw new Error("No active session");
  setActiveSessionId("");
  setActiveSubSessionId("");
  deleteSubSessions();                    // ← deletes ALL sub-sessions
  store?.delRow(SESSION_TABLE_ID, activeSessionId);  // ← deletes the session row
};
```

## Affected feature

This is a prerequisite for the recurring task completion stats feature — historical sub-sessions from cancelled sessions should still count toward average completion times if they represent completed work segments.
