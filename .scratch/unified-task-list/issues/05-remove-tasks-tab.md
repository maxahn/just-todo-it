Status: ready-for-agent
Type: task
Blocked by: 04

# Remove Tasks tab from bottom navigation

Delete the Tasks tab screen (`app/tabs/(tabs)/tasks.tsx`) and remove its entry from the tab layout (`app/tabs/(tabs)/_layout.tsx`). Bottom nav goes from 5 tabs to 4: Today, Current Task, Summary, Settings.

Check if `useSortedIncompleteTasks` in `store/hooks/queries/useTasks.tsx` and `TaskCard` component are now dead code. If nothing else references them, delete them.

## Context
- Spec: `.scratch/unified-task-list/spec.md`
- Tab layout: `app/tabs/(tabs)/_layout.tsx`
- Tasks screen: `app/tabs/(tabs)/tasks.tsx`
- `useSortedIncompleteTasks`: `store/hooks/queries/useTasks.tsx`
