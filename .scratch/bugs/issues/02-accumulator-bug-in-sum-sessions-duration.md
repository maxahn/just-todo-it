# BUG: Accumulator bug in sumSessionsDuration

Status: ready-for-agent
Severity: high
Found: 2026-11-27 (architecture review)

## Location

`features/tasks/utils/sumSessionsDurationMs.ts:24`

## Description

The `sumSessionsDuration` function divides by 1000 (ms → seconds) inside the `reduce` callback on every iteration. This means the first iteration's result is converted to seconds, then the second iteration adds milliseconds to seconds, producing a wrong total. The sibling function `sumSessionsDurationTable` does this correctly — it accumulates in ms and divides once at the end (line 15).

## Reproduction

Pass an array with 2+ `SubSession` entries to `sumSessionsDuration`. The result will be incorrect — the more sessions, the more wrong it gets.

Example: two 10-second sub-sessions should sum to 20 seconds, but the bug produces ~10.01 seconds (first 10000ms / 1000 = 10, then (10 + 10000) / 1000 = 10.01).

## Fix

Move the `/ 1000` division outside the reduce, matching the pattern in `sumSessionsDurationTable`:

```typescript
return Math.floor(
  sessions.reduce((acc, session) => {
    const msDuration = new Date(session.end).getTime() - new Date(session.start).getTime();
    return acc + msDuration;
  }, 0) / 1000
);
```

## Comments
