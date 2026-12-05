Status: resolved

# Preserve completed sub-sessions when cancelling a session

## Problem

When a user cancelled a session, `cancel()` deleted **all** sub-sessions for that session. This discarded completed sub-sessions (ones with both `start` and `end` set) that represent real work the user already did.

> Note: the session lifecycle moved out of the retired `TasksContext.tsx` into the `useSession` hook (ADR 0001). The current implementation lives at `features/tasks/hooks/useSession.ts` (`cancel`).

## Expected behavior

- The **active (incomplete) sub-session** (no `end` timestamp) should be deleted — the user didn't finish that segment.
- **Completed sub-sessions** (have both `start` and `end`) should be preserved and remain associated with the task, since they represent actual work done.

## Implementation

`features/tasks/hooks/useSession.ts` (`cancel`):

```ts
const cancel = () => {
  if (!activeSessionId) throw new Error("No active session");
  const hasCompletedSubSessions = deleteIncompleteSubSessions();
  if (!hasCompletedSubSessions) {
    store?.delRow(SESSION_TABLE_ID, activeSessionId);
  } else {
    store?.setPartialRow(SESSION_TABLE_ID, activeSessionId, {
      cancelledAt: new Date().toISOString(),
    });
  }
  setActiveSessionId("");
  setActiveSubSessionId("");
  setIsTimerPaused(false);
};
```

`deleteIncompleteSubSessions` (`store/hooks/queries/useActiveSessionsQuery.ts`) deletes only sub-sessions without an `end` and returns whether any completed ones remained. When completed work exists the session row is kept and stamped `cancelledAt`; otherwise it is deleted.

Covered by tests in `features/tasks/hooks/__tests__/useSession.test.tsx` (`describe("useSession.cancel")`).

## Affected feature

This is a prerequisite for the recurring task completion stats feature — historical sub-sessions from cancelled sessions should still count toward average completion times if they represent completed work segments.
