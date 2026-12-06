# Project Reference for Claude

## What This App Is

**Just TODO It** (product name: **Task Focus**) is a React Native mobile app that connects to the Todoist API, pulls the user's tasks, sorts them by priority and due date, and presents them one at a time for focused execution. The core loop: pick the top task, estimate how long it will take, start a timer, and try to beat your estimate.

The app is a personal project by Max. It is not a web app — it runs on iOS and Android via Expo with a dev client build (Expo Go does not work).

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Expo 58, React Native 0.88, Expo Router (file-based routing) |
| Language | TypeScript |
| UI | Gluestack UI (built on NativeWind / Tailwind CSS) |
| Local database | TinyBase (MergeableStore) persisted to SQLite via expo-sqlite |
| Server state | @tanstack/react-query (for Todoist API calls) |
| Client state | Zustand (minimal usage), TinyBase values (active task/session IDs, timer pause state) |
| Auth | Todoist API key stored in expo-secure-store (manual entry, no OAuth yet) |
| Styling | NativeWind (Tailwind CSS for React Native), dark mode default |

## Project Structure

```
app/                        # Expo Router file-based routes
  _layout.tsx               # Root layout — provider tree (Auth → TinyBase → ReactQuery → Tasks → Gluestack → Theme)
  authenticate.tsx          # API key entry screen
  index.tsx                 # Entry redirect
  tabs/(tabs)/
    today/index.tsx         # Unified task hub — metrics, filtered task list (FlashList), completed section
    current-task/
      index.tsx             # Active task detail — estimate, start, complete
      timer.tsx             # Countdown timer with session tracking
    summary/index.tsx       # Completed tasks summary (today, this week, etc.)
    settings/               # App settings — API key update, DB viewer

features/                   # Domain logic, grouped by feature
  authentication/           # AuthProvider context, secure-store token, fetch wrappers
  configuration/            # Default config values
  tasks/
    components/             # FilterPillBar, TaskListItem, MissionTask, Stopwatch, TaskTimer
    hooks/                  # useActiveTask, useSession, useSync (lifecycle, over TinyBase); useTaskQuery, etc.
    remote/                 # TaskRemoteSource interface + TodoistRemoteSource impl (the Remote Source seam)
    types.ts                # TodoistTask, Task, TaskExtra, Session, SubSession
    utils/                  # sortTasks, formatTime, formatUnit, getPriorityColor, sumSessionsDurationMs

store/                      # TinyBase store setup and persistence
  index.ts                  # Store creation, table schemas, value schemas
  queries.ts                # TinyBase query definitions (incompleteTasks, etc.)
  hooks/                    # useAndStartPersister, useActiveSessionsQuery, useTasks
  util/                     # formatTask (Sync item → stored Task translation)

components/                 # Shared components
  ui/                       # Gluestack UI primitives (button, modal, text, etc.)

hooks/                      # App-wide hooks (useColorScheme, useAppStateChange, useThemeColor)
constants/                  # Colors.ts
util/                       # Date formatting, localStorage helpers
```

## Data Model (TinyBase Tables)

### `tasks` — Todoist tasks synced from API
Rows keyed by Todoist task ID. Fields: `id`, `content`, `description`, `priority` (1-4, 4 is highest in Todoist), `dueDate`, `dueIsRecurring`, `dueString`, `order`, `isCompleted`, `createdAt`, `projectId`, `sectionId`, `url`, etc.

### `tasks_extra` — Task metadata (mostly local)
Rows keyed by task ID. Fields: `estimatedDuration` (minutes, **optional — no default**; absent means "no estimate"), `anxietyLevel`, `difficulty`. `anxietyLevel` and `difficulty` are user-entered and local-only. `estimatedDuration` is the exception: it is **two-way synced** with the task's native Todoist duration — pull *seeds* it when no local estimate exists but never overwrites or clears one that does (the local value wins), and in-app edits push back (ADR 0004).

### `sessions` — Work sessions
One session = one continuous attempt to work on a task. Fields: `id`, `taskId`, `subtaskId` (nullable — set when the session is attributed to a specific subtask of a broken-down task; absent/empty means a pre-breakdown session). The active session's `subtaskId` is set (re-attribution, no new session) when a task is broken down mid-session, and threaded in via `useSession().start(taskId, subtaskId?)` for subsequent subtasks.

### `subtasks` — Local-only task breakdown items (ADR 0005)
Rows for the children created when a user breaks a task down. Fields: `id`, `parentTaskId`, `title`, `order` (0-based sequence), `estimatedDuration` (minutes, **optional — no default**, same convention as `tasks_extra.estimatedDuration`), `isCompleted` (default `false`). Subtasks are **local-only** — not synced to Todoist, distinct from Todoist's native sub-tasks (via `parentId`), and not carried over to recurring task occurrences. **Sync-exclusion invariant:** subtasks are excluded from sync reconciliation — a full-sync prune-by-absence of a parent task does **not** delete its subtask rows (`cascadeDeleteTask` touches only `tasks`/`tasks_extra`); subtask rows cascade only when a `tasks` row is explicitly deleted by the app, never as a side effect of a sync. Logic lives in the `useBreakdown` hook; see GLOSSARY `Subtask`/`Breakdown`.

### `sub_sessions` — Timer segments within a session
Pausing the timer ends the current sub-session; resuming starts a new one. Fields: `id`, `sessionId`, `start` (ISO), `end` (ISO), `distractionCount`, `taskCompleted`.

### `distractions` — Distraction log entries
Fields: `id`, `sessionId`, `timestamp`.

### TinyBase Values (global state)
- `activeTaskId` — currently selected task
- `activeSessionId` — current work session
- `activeSubSessionId` — current timer segment
- `isTimerPaused` — whether timer is paused
- `isSyncing` — whether an inbound sync is in flight (shared across screens, since there is no provider to hold it)
- `syncToken` — the persisted Todoist Sync Token returned by the last successful `/sync`. Empty means "no token yet"; the next sync then sends `"*"` for a full (first/recovery) sync. Persisted with the store so it survives restarts.

## Key Concepts

### Task Lifecycle
1. Tasks sync from Todoist API → stored in `tasks` table
2. User views sorted (by due date + priority) incomplete tasks
3. User selects a task → becomes `activeTaskId`
4. User sets estimated duration (stored in `tasks_extra`)
5. User starts timer → creates a `session` and first `sub_session`
6. Pausing → ends current `sub_session`; resuming → starts new `sub_session`
7. Completing → marks done locally + closes the task in the Remote Source, finishes session
8. Cancelling → discards the incomplete sub-session (preserving any completed ones), returns to task view

Lifecycle state and actions live in three plain hooks over TinyBase, each scoped to one concern (ADR 0001): **`useActiveTask`** (selection + local metadata), **`useSession`** (`start`, `togglePause`, `cancel`, `complete`), **`useSync`** (`sync`, `isSyncing`, plus `useSyncOnMount`).

### Data Sync (One-Way, behind the Remote Source seam)
The app depends on the `TaskRemoteSource` interface (`pullChanges`, `closeTask`, `reopenTask`, `updateTaskDuration`), not on Todoist directly — `TodoistRemoteSource` is the only implementation today (ADR 0002/0003/0004).
- Remote → Local: `useSync().sync()` reads the persisted `syncToken`, calls `remoteSource.pullChanges(sinceToken)` (sending `"*"` when the token is empty, i.e. a first or recovery full sync), and applies the returned change set with an **upsert-only, incremental** merge — it never drops and replaces the table.
  - The merge and the new `syncToken` are written in a single `store.transaction`, so a crash can never leave the token ahead of the data it describes (`applyChangeSet` in `useSync.ts`).
  - Upsert: changed rows are `setRow`'d into `tasks`; untouched rows survive. Deletes (`isDeleted`) remove the `tasks` row **and cascade-delete its `tasks_extra` row**; `sessions` / `sub_sessions` / `distractions` are immutable history and are never touched.
  - A failed or offline pull throws before anything is written, so the last-good `tasks` / `tasks_extra` / `syncToken` are left intact.
  - Incremental syncs delete solely via the per-item `isDeleted` flag. A **successful full sync** additionally reconciles by absence (local task ids missing from the full payload are pruned); this delete-by-absence happens only on a successful full sync, never on a partial/incremental one.
  - If the server rejects a stale token (HTTP 4xx), `TodoistRemoteSource` transparently retries once with `"*"` and reports the result as a full sync; a network failure (not an `HttpError`) propagates so the caller keeps its last-good state.
- Local → Remote: task completion is pushed back via `remoteSource.closeTask(id)` inside `useSession().complete()`; and the **estimated duration** is pushed back via `remoteSource.updateTaskDuration(id, minutes | null)` from `useActiveTask().setEstimatedDuration` — an immediate, fire-and-forget POST (local write first, rejection logged, never reverted), the duration-only firing of ADR 0002's deferred outbound engine (ADR 0004). No other field is pushed.
- Local-only data: `anxietyLevel` / `difficulty` on `tasks_extra`, `sessions`, `sub_sessions`, `distractions`, `subtasks` (`tasks_extra.estimatedDuration` is the exception — it syncs back). `subtasks` are additionally excluded from sync reconciliation — see the `subtasks` table above and ADR 0005.

**Known trade-off (stale completion):** a non-recurring task completed *outside* the app arrives in one sync with `checked = true` and is then dropped from subsequent payloads. The app upserts it once (the `isCompleted` row filter hides it) and never hears about it again. If that one sync is missed, the task lingers locally as stale-incomplete until the next full resync reconciles it away.

### Provider Tree (app/_layout.tsx)
```
AuthProvider
  └─ TinyBaseProvider (store + queries)
      ├─ SyncOnMount (runs the one-time startup sync via useSyncOnMount; renders null)
      └─ GluestackUIProvider (dark mode)
          └─ ThemeProvider
              └─ Slot (router)
```

There is deliberately **no** task-state provider (ADR 0001). Task lifecycle state is read directly from TinyBase via the `useActiveTask` / `useSession` / `useSync` hooks, so each consumer re-renders only on the values it uses. Do not "restore" a `TasksProvider`; add new shared task state as a TinyBase value instead.

## Development

### Prerequisites
- Node.js 21.7+
- EAS CLI (`npx eas`)
- A Todoist API key (entered in-app on first launch)

### Running
```bash
npm install
npx expo start          # Requires a dev client build, not Expo Go
```

### Building (EAS)
```bash
npx eas build --profile development --platform ios   # iOS simulator
npx eas build --profile development --platform android
```

Profiles: `development`, `develop-staging`, `staging`, `preview`, `production` — see `eas.json`.

### Environment
`.env` file with: `BASE_URL`, `AUTH_API_URL`, `API_URL`, `CHANNEL`

`CHANNEL` env var selects the build channel in `app.config.js`, which sets the app name prefix and bundle identifier.

### Linting and Formatting
- ESLint with Prettier integration
- Config in `eslint.config.mjs` and `.prettierrc`
- Run: `npm run lint`

## Known WIP / Technical Debt
- `MissionTask.tsx` still carries the retired "Mission" name (cosmetic rename deferred); the hook/context "Mission" vocabulary is otherwise gone in favor of Active Task
- `app.config.js` staging case has hardcoded "Ray Asset Tracker" app name (copy-paste from another project)
- Two-way sync is done **for duration only** — the estimated duration syncs with Todoist's native duration both ways, with the local value authoritative on pull (ADR 0004). General two-way sync is still deferred (ADR 0002): changes to task content/priority/due date don't push back to Todoist, and there is no outbound mutation queue / offline retry for the push-back (an estimate edited offline isn't retried to Todoist, but the local value survives — pull only seeds a missing estimate and never overwrites a local one).
