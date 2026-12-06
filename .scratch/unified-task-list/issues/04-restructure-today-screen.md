Status: ready-for-agent
Type: task
Blocked by: 02, 03

# Restructure Today screen with FlashList

Replace the `ScrollViewScreenWrapper` + `VStack` layout with a structure where:

1. **TodayMetricCard** renders above the filter bar, only when active filter is `"today"`.
2. **Filter pill bar** is fixed above the FlashList (not part of scrollable area).
3. **FlashList** (from `@shopify/flash-list`) renders the task list using `TaskListItem` components.
   - `estimatedItemSize` based on collapsed `TaskListItem` height.
   - Pull-to-refresh triggers `refetchTasks(sync)`.
   - Single `expandedTaskId` state, auto-expanded to first task.
4. **CompletedTodaySection** renders as `ListFooterComponent` on the "Today" filter only. Returns `null` on other filters and when empty.
5. **Dynamic title**: "Up Next & Ready" for `today`/`3days`/`1week`; "All Tasks" for `all`.
6. **Empty state**: simple "No tasks" text when filtered list is empty.
7. **Instant filter switching**: no animation on filter change.
8. **Filter always resets to "Today"**: local `useState` defaulting to `"today"`, no persistence.
9. **Active task redirect** stays as-is.

The filter state now lives in the Today screen (lifted from UpNextSection), since it controls the metric card and footer visibility too.

## Context
- Spec: `.scratch/unified-task-list/spec.md`
- Today screen: `app/tabs/(tabs)/today/index.tsx`
- UpNextSection: `features/tasks/components/UpNextSection.tsx`
- CompletedTodaySection: `features/tasks/components/CompletedTodaySection.tsx`
- TodayMetricCard: `features/tasks/components/TodayMetricCard.tsx`
- TaskListItem: `features/tasks/components/TaskListItem.tsx`
- Data hook: `useFilteredIncompleteTasks` in `store/hooks/queries/useDashboard.ts`
- Sort: `compareTasksByDueDateAndPriority` in `features/tasks/utils/sortTasks.ts`
