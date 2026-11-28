# BUG: Stale state read in defer logic

Status: ready-for-agent
Severity: medium
Found: 2026-11-27 (architecture review)

## Location

`app/tabs/(tabs)/current-task/index.tsx:38-42`

## Description

`handleDefer` calls `setDeferOffset(prev => prev + 1)` to increment the offset, then immediately calls `initializeActiveMission()`. Because React state updates are asynchronous, `initializeActiveMission` still sees the old `deferOffset` value. The deferred task selection uses a stale offset, so the user sees the same task instead of the next one.

## Reproduction

1. Open the current-task screen with an active task
2. Tap the defer button
3. The same task remains active instead of advancing to the next task

## Fix

Either pass the new offset directly to `initializeActiveMission` as a parameter, or use a `useEffect` that reacts to `deferOffset` changes:

```typescript
const handleDefer = () => {
  setDeferOffset(prev => prev + 1);
};

useEffect(() => {
  initializeActiveMission(deferOffset);
}, [deferOffset]);
```

## Comments
