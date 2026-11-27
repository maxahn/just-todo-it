# Architecture Review — 2026-11-27

## Summary

Review of the just-todo-it (DevTaskFocus) codebase, focused on architectural friction: shallow modules, leaky seams, and untestable interfaces. The highest-churn files (`TasksContext.tsx` at 19 changes, `index.tsx` at 19, `tasks.tsx` at 17) drove the focus.

## Candidates

### 1. Deepen the Task Lifecycle Module — Strong

**Files:** `features/tasks/contexts/TasksContext.tsx`, `features/tasks/hooks/useActiveMission.ts`, `store/hooks/queries/useActiveSessionsQuery.ts`, `app/tabs/(tabs)/current-task/index.tsx`

**Problem:** `TasksContext` is a god module with a 17-member interface mixing entity tracking, timer state, mutations, and API sync. Every consumer re-renders on any change. Three interface members (`getIsActive`, `getTotalSessionsDuration`, `removeSession`) are stubs that always return `false`/`0`/void.

**Solution:** Split into three deep modules — Active Task (interface: `activeTask`, `setActiveTask(id)`), Session Lifecycle (interface: `start()`, `pause()`, `finish()`, `cancel()`), and Sync (interface: `sync()`, `completeTask(id)`). Delete the three stubs.

**Wins:**
- Interface shrinks from 17 to 2+4+2 members
- Re-renders scoped per module instead of global
- Each module testable through its own interface
- Session bugs concentrate in one module (locality)

### 2. Consolidate the Store into a Deep Data Module — Strong

**Files:** `store/index.ts`, `store/queries.ts`, `store/hooks/queries/useTasks.tsx`, `store/hooks/queries/useActiveSessionsQuery.ts`, `store/util/syncTasksFromApi.ts`, `store/util/fetchAndFormatTasksFromApi.ts`

**Problem:** The store layer is a cluster of shallow pass-throughs. `queries.ts` defines a query that `useTasks.tsx` immediately overwrites with the same query ID. Six hooks reach through to the TinyBase singleton. Callers must know TinyBase internals (table IDs, query IDs, `useRow`, `useResultTable`).

**Solution:** Collapse into one deep module that owns query definitions, hides table IDs, and exports domain-named hooks. Accept the store via a creation function so tests can substitute in-memory persistence.

**Wins:**
- Query definitions live in one place, not two (locality)
- Callers import hooks, never touch TinyBase API (leverage)
- Two adapters (SQLite + in-memory) justify the seam
- `queries.ts` deleted — it fails the deletion test

### 3. Excise the Dead Data Layer — Strong

**Problem:** Three state management libraries installed (TinyBase, React Query, zustand), two mostly dead. 13+ orphaned files from prior migrations create false seams.

**Files to remove:**
- `features/tasks/hooks/useTaskQuery.ts`, `useTasksQuery.ts`, `useTaskMutation.ts` (dead React Query hooks)
- `util/localStorage/getData.ts`, `setData.ts`, `KEYS.ts`, `types.ts` (pre-TinyBase remnants)
- `features/configuration/defaultConfig.ts` (never imported)
- `features/tasks/utils/formatUnit.ts` (never imported)
- `util/date/isToday.ts` (never imported — `date-fns` `isToday` used instead)
- `hooks/useColorScheme.ts`, `hooks/useColorScheme.web.ts` (shadowed by `components/useColorScheme.ts`)
- `hooks/useThemeColor.ts` (never imported by any screen)
- `constants/Colors.ts` (only used by dead code)
- `zustand` npm package (installed, zero imports)

**Solution:** Delete dead files, replace the one surviving React Query mutation with a direct fetch call, remove `zustand` and `@tanstack/react-query` from dependencies.

**Wins:**
- One data pattern to understand, not three (locality)
- 13 files deleted that fail the deletion test
- `QueryClientProvider` removed from provider stack (7 → 6 levels)
- Two unused npm packages dropped from bundle

### 4. Extract the Timer as a Deep Module — Worth Exploring

**Files:** `features/tasks/components/TaskTimer.tsx`, `features/tasks/components/Stopwatch.tsx`, `features/tasks/contexts/TasksContext.tsx` (timer portion), `store/hooks/queries/useActiveSessionsQuery.ts`, `features/tasks/utils/sumSessionsDurationMs.ts`

**Problem:** Timer logic is scattered across five files and the god context. Understanding elapsed time requires tracing through TaskTimer, Stopwatch, useActiveSessionsQuery, sumSessionsDurationMs, and TasksContext. Three bugs hide in the gaps (Rules of Hooks violation, accumulator error, interval drift).

**Solution:** Extract a single `useTimer(taskId)` hook that owns interval management, offset calculation, sub-session lifecycle, and duration accumulation.

**Wins:**
- All timer bugs concentrate in one module (locality)
- One hook replaces five scattered imports (leverage)
- Rules of Hooks violation eliminated structurally
- Testable with fake timers — no store mocking needed

### 5. Seal the Auth Seam — Speculative

**Files:** `features/authentication/contexts/AuthProvider.tsx`, `features/authentication/util/authenticatedFetch.ts`, `features/authentication/components/AuthTokenForm.tsx`, `app/tabs/(tabs)/player.tsx`

**Problem:** Auth state leaks through parallel paths. The context holds a token nobody reads (`authenticatedFetch` reads from SecureStore directly). `player.tsx` bypasses the context entirely via `getAuthToken()`. Saving a new token through `AuthTokenForm` requires an app restart because the context is never refreshed.

**Solution:** Seal the auth module: `login(token)` both persists to SecureStore and updates context state. Remove the parallel `getAuthToken()` path from `player.tsx`.

**Wins:**
- Token state changes in one place (locality)
- No app restart after token change
- Single seam, no parallel paths

## Bugs Found

Seven bugs were discovered and filed as tickets in `.scratch/bugs/issues/`:

| # | Bug | Severity | Location |
|---|-----|----------|----------|
| 01 | Rules of Hooks violation — `useRow` inside `renderItem` | High | `TaskTimer.tsx:155` |
| 02 | Accumulator bug — divides by 1000 inside reduce loop | High | `sumSessionsDurationMs.ts:24` |
| 03 | Missing parens — `await handleFetchAndSyncTasks` never calls the function | High | `current-task/index.tsx:50` |
| 04 | Stale state — defer reads old offset after `setState` | Medium | `current-task/index.tsx:38-42` |
| 05 | Inverted overdue check — `isAfter` marks future as overdue | Medium | `MissionTask.tsx:29` |
| 06 | `isSyncing` never set to true | Low | `TasksContext.tsx:79` |
| 07 | Dynamic Tailwind class not compiled | Low | `TaskCard.tsx:29` |

## Other Observations

- **Console.log pollution:** 15+ `console.log` statements in production code, including one in `TasksProvider` that fires on every render of the app-wide provider.
- **Test coverage:** Only `sortByDueDateAndPriority` has tests. The highest-churn file (`TasksContext.tsx`) has zero coverage.
- **Naming inconsistency:** File `useActiveMission.ts` exports `useTasksAndSessions`, error says "useActiveMission", provider is `TasksProvider`.
- **Schema/type drift:** `Task.commentCount` exists in type but not in TinyBase schema; schema has `durationAmount`/`durationUnit` but `Task` type has them commented out; `SubSession.distractionCount` and `DISTRACTION_TABLE_ID` are defined but never written to.
- **Destructive debug screen:** `summary/index.tsx` can delete entire TinyBase tables — appears to be a dev tool left in the production tab bar.

## Recommended Order

1. **Candidate 3** (dead code cleanup) — zero design risk, clears the ground
2. **Candidate 1** (god context split) — highest leverage, makes the highest-churn code testable
3. **Candidate 2** (store consolidation) — deepens the data layer along seams exposed by the first two
4. **Candidate 4** (timer extraction) — fixes three bugs structurally while deepening the module
5. **Candidate 5** (auth seam) — lower priority, tackle when auth becomes a pain point
