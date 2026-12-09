# Unified Task List

Status: ready-for-agent

## Problem Statement

The app has two separate surfaces for browsing incomplete tasks: the Today screen's "Up Next & Ready" section (filtered by date range) and the Tasks tab (a flat list of all incomplete tasks). Users must switch tabs to see tasks outside their date filters, and the Tasks tab offers no filtering, sorting context, or inline actions — just a tap-to-activate list. This split creates friction and makes it unclear where the "real" task list lives.

## Solution

Consolidate all task browsing into the Today screen by adding an "All" filter to the existing filter bar and removing the Tasks tab entirely. The task list becomes a virtualized FlashList for performance. The Today screen becomes the single hub for viewing, filtering, and acting on tasks.

## User Stories

1. As a user, I want to see all my incomplete tasks in one place, so that I don't have to switch between two tabs to find work.
2. As a user, I want to filter my task list by "Today", "Next 3 Days", "1 Week", or "All", so that I can focus on a time horizon that suits my planning needs.
3. As a user, I want the "All" filter to show every incomplete task regardless of due date (including undated tasks), so that nothing falls through the cracks.
4. As a user, I want overdue tasks to appear in every filter (not just "Today"), so that I'm always reminded of tasks that need attention.
5. As a user, I want to expand any task in the list to see details, edit estimates, start a timer, or mark it complete, so that I can act on tasks without navigating elsewhere.
6. As a user, I want the task list to scroll smoothly even with hundreds of tasks, so that the "All" view remains usable at scale.
7. As a user, I want the metric card (estimated vs. actual time) to appear only on the "Today" filter, so that the numbers stay meaningful and don't mislead me on broader views.
8. As a user, I want the "Completed Today" section to appear only on the "Today" filter, so that it's contextually relevant.
9. As a user, I want the section title to read "Up Next & Ready" on date-scoped filters and "All Tasks" on the "All" filter, so that the heading matches what I'm looking at.
10. As a user, I want pull-to-refresh on the task list to trigger a sync, so that I can get the latest tasks from Todoist.
11. As a user, I want the filter to always reset to "Today" when I navigate away and back or cold-launch the app, so that I land on the most actionable view.
12. As a user, I want the first task in the list to be auto-expanded, so that I immediately see that items are interactive.
13. As a user, I want to see a "No tasks" message when a filter has no results, so that the screen doesn't look broken.
14. As a user, I want 4 tabs in the bottom nav (Today, Current Task, Summary, Settings) instead of 5, so that the navigation is simpler and there's no redundant Tasks tab.
15. As a user, I want the active-task redirect to the timer screen to continue working, so that mid-session I'm taken straight to the timer.

## Implementation Decisions

- **Remove the Tasks tab**: Delete the tasks screen and its route. Update the tab layout from 5 tabs to 4 (Today, Current Task, Summary, Settings).
- **Extend `DateFilter` type**: Add `"all"` to the existing `"today" | "3days" | "1week"` union. The `"all"` case in `isDueInRange` (or equivalent) returns `true` for any incomplete task, including undated ones.
- **Overdue tasks in all filters**: Change `isDueInRange` so that overdue tasks (due date before today) appear in every filter, not just `"today"`. Currently line 28 of `useDashboard.ts` restricts overdue to `filter === "today"`.
- **"All" filter includes undated tasks**: Currently `isDueInRange` returns `false` when `dueDate` is falsy. The `"all"` filter must bypass this early return.
- **Extract a reusable filter pill bar component**: Pull the inline pill UI out of `UpNextSection` into its own component. It accepts the filter options, the active filter, and an `onFilterChange` callback.
- **Replace ScrollView with FlashList**: Install `@shopify/flash-list`. The Today screen's `ScrollViewScreenWrapper` is replaced by a layout where the metric card and filter bar are fixed above a `FlashList`. The `FlashList` renders `TaskListItem` components. `estimatedItemSize` is based on the collapsed `TaskListItem` height.
- **Use `TaskListItem` everywhere**: The `TaskCard` component (used by the old Tasks screen) is no longer needed for task browsing. All filters use the expandable `TaskListItem`.
- **Completed section as ListFooterComponent**: `CompletedTodaySection` renders as the FlashList's `ListFooterComponent` on the "Today" filter. Returns `null` on other filters and when there are no completed tasks.
- **Metric card conditional rendering**: `TodayMetricCard` renders above the filter bar only when the active filter is `"today"`.
- **Dynamic section title**: "Up Next & Ready" for `today`/`3days`/`1week`; "All Tasks" for `all`.
- **Filter resets to "Today"**: The filter is local `useState` defaulting to `"today"`. No persistence — navigation away and back, or cold launch, always lands on "Today".
- **Instant filter switching**: No transition animation when changing filters. The FlashList data swaps immediately.
- **Pull-to-refresh on FlashList**: The `refreshControl` prop on FlashList triggers `refetchTasks(sync)`, same as the current pull-to-refresh behavior.
- **Empty state**: A simple `Text` component reading "No tasks" when the filtered list is empty. No illustration.
- **Sort order**: All filters use `compareTasksByDueDateAndPriority` — dated tasks first (earliest due date wins), undated tasks after (sorted by priority). Same sort the app already uses.
- **Single expanded task**: One `expandedTaskId` state, auto-set to the first task ID via `useEffect` when the list changes.

## Testing Decisions

- **Test external behavior, not implementation**: Tests assert which task IDs a hook returns for a given store state and filter value. They do not assert internal sorting steps, component renders, or FlashList configuration.
- **Primary seam: `useFilteredIncompleteTasks` hook**: This is the data layer that determines which tasks appear for each filter. It already has prior art in `store/hooks/queries/__tests__/useDashboard.test.tsx` using `createTestStore` + `testStoreWrapper` + `renderHook`.
- **New test cases for the hook**:
  - `"all"` filter returns every incomplete task (dated and undated).
  - `"all"` filter sorts dated before undated, by due date then priority.
  - Overdue tasks appear in `"3days"` and `"1week"` filters (not just `"today"`).
  - Undated tasks do not appear in `"today"`, `"3days"`, or `"1week"` filters.
  - Completed tasks are excluded from `"all"`.
- **No new seams needed**: The filter bar extraction and FlashList swap are presentation changes. The data correctness lives entirely in the hook.

## Out of Scope

- Reusable filter pill bar used outside the Today screen (extracted for cleanliness, not for multi-screen reuse).
- Search or text-based filtering within the task list.
- Multi-select or batch actions on tasks.
- Persisting the selected filter across sessions.
- Sorting options beyond the existing due-date-then-priority sort.
- Changes to the `TaskListItem` expand/collapse behavior or its internal UI.
- Changes to the sync mechanism, Remote Source, or data model.

## Further Notes

- The `useSortedIncompleteTasks` hook in `useTasks.tsx` (used by the old Tasks screen) may become dead code after this change. It can be removed if nothing else references it.
- The `TaskCard` component may also become dead code if it was only used by the Tasks screen. Verify before removing.
- `@shopify/flash-list` requires a known `estimatedItemSize`. Measure the collapsed `TaskListItem` height during development and hardcode it. FlashList handles the one-expanded-item height difference gracefully.
