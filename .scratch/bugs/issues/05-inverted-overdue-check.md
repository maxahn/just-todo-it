# BUG: Inverted overdue date logic in MissionTask

Status: ready-for-agent
Severity: medium
Found: 2026-11-27 (architecture review)

## Location

`features/tasks/components/MissionTask.tsx:29`

## Description

The overdue check reads:
```typescript
isAfter(dueDate, new Date().setHours(0, 0, 0, 0)) || !isToday(dueDate)
```

`isAfter(dueDate, today)` is true when `dueDate` is in the future, which is the opposite of overdue. This marks future-dated tasks as overdue and today's tasks as not overdue.

Additionally, the code imports `isToday` from `date-fns` while a custom `isToday` exists at `util/date/isToday.ts` (unused).

## Reproduction

1. Have a task with a due date in the future (e.g., tomorrow)
2. Open the current-task screen
3. The task incorrectly shows the overdue styling

## Fix

Flip to `isBefore`:
```typescript
isBefore(dueDate, new Date().setHours(0, 0, 0, 0)) && !isToday(dueDate)
```

This marks a task as overdue only when its due date is before today and it is not due today.

## Comments
