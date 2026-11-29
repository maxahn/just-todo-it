Status: ready-for-agent
Blocked by: 03, 04, 05

# Migrate consumers + root layout

Spec §"Consumer migration", §"Deletions" (dead UI). Repoint every consumer of
`useTasksAndSessions()` to the specific new hook(s) it needs, remove the
provider from the tree, add `useSyncOnMount()`, and remove the dead Sub-Session
delete (X) button.

## Changes
- `app/_layout.tsx`: remove `TasksProvider` import + wrapper. Call
  `useSyncOnMount()` inside the TinyBase provider (a tiny child component
  rendered under `<TinyBaseProvider>` so it has store context, e.g. a
  `<SyncOnMount />` that returns null, OR call it in `RootLayoutNav` — but note
  `useSyncOnMount` needs to be inside the TinyBase provider, and `RootLayoutNav`
  renders the provider, so use a child component).
- `app/tabs/(tabs)/tasks.tsx`: `setActiveTaskId`→`useActiveTask().setActiveTask`;
  `isSyncing`+`handleFetchAndSyncTasks`→`useSync()` (`isSyncing`, `sync`).
- `app/tabs/(tabs)/current-task/index.tsx`: Active Task
  (`activeTaskId`, `setActiveTask`) + Session (`activeSessionId` — read via
  `useSession` or `useValue`) + Sync (`isSyncing`, `sync`). Keep the stale-defer
  behavior as-is (out of scope per spec). `handleFetchAndSyncTasks`→`sync`.
- `app/tabs/(tabs)/current-task/timer.tsx`: `activeTaskId`→`useActiveTask()`.
- `features/tasks/components/MissionTask.tsx`: `isCompleting`, `complete`,
  `start` from `useSession`; `updateTaskExtra` from `useActiveTask`. (Keep the
  component's "Mission" name — rename is out of scope.)
- `features/tasks/components/TaskTimer.tsx`: `isTimerPaused`, `complete`,
  `togglePause`, `activeSessionId`, `cancel` from `useSession`; `activeTaskId`
  from `useActiveTask`. **Remove** the `removeSession` prop/usage AND the X
  delete button in `SubSessionRow` entirely (dead UI). `SubSessionRow` keeps
  only the duration/time display.

## Notes
- Method name mapping: `setActiveTaskId`→`setActiveTask`, `startTask`→`start`,
  `completeTask`→`complete`, `toggleIsTaskPaused`→`togglePause`,
  `cancelSession`→`cancel`, `handleFetchAndSyncTasks`→`sync`.
- After this ticket there must be ZERO imports of `useActiveMission` /
  `useTasksAndSessions` / `TasksContext` / `TasksProvider` outside the files
  deleted in 07.

## Done when
- App compiles with new hooks; no new typecheck/lint errors vs baseline; dead X
  button gone; provider gone; mount sync wired.
