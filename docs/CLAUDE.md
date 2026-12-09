# Project Reference for Claude

## What This App Is

**Just TODO It** (product name: **Task Focus**) is a React Native mobile app that connects to the Todoist API, pulls the user's tasks, sorts them by priority and due date, and presents them one at a time for focused execution. The core loop: pick the top task, estimate how long it will take, start a timer, and try to beat your estimate.

The app is a personal project by Max. It is not a web app — it runs on iOS and Android via Expo with a dev client build (Expo Go does not work).

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Expo ~58.1, React Native 0.88, Expo Router (file-based routing) |
| Language | TypeScript |
| UI | Gluestack UI v2 (vendored under `components/ui/`, built on NativeWind v4 / Tailwind CSS) |
| Local database | TinyBase ^6 (MergeableStore) persisted to SQLite via expo-sqlite |
| App state | TinyBase only — tables for domain data, TinyBase values for active task/session IDs, timer pause, sync flags. No Zustand, no React Query (sync is hand-rolled behind the Remote Source seam). |
| Auth | Todoist API key stored in expo-secure-store (manual entry, no OAuth yet) |
| Styling | NativeWind (Tailwind CSS for React Native). The app forces **light** mode on `GluestackUIProvider`; the Tailwind `darkMode: "media"` wiring and the `DARK_MODE=media` start scripts exist but light is pinned today. Fonts: Plus Jakarta Sans, Inter, JetBrains Mono (the "TempoDo" design system). |

## Project Structure

```
app/                        # Expo Router file-based routes
  _layout.tsx               # Root layout — provider tree (Auth → TinyBase → Gluestack → Theme)
  authenticate.tsx          # API key entry screen
  index.tsx                 # Entry redirect
  modal.tsx                 # Shared modal route
  tabs/(tabs)/
    _layout.tsx             # Tab bar definition (register tabs here)
    today/index.tsx         # Unified task hub — metrics, filtered task list (FlashList), completed section
    current-task/
      index.tsx             # Active task detail — estimate, start, complete
      timer.tsx             # Countdown timer with session tracking
      session-summary.tsx   # Post-session summary (duration vs. estimate, distractions)
    summary/index.tsx       # Completed tasks summary + TinyBase table browser / reset
    settings/               # API key update (index), DB viewer (database.tsx), component-library showcase (components.tsx)

features/                   # Domain logic, grouped by feature
  authentication/           # AuthProvider context, secure-store token, fetch wrappers
  tasks/
    components/             # FilterPillBar, TaskListItem, MissionTask, Stopwatch, TaskTimer, DistractionButton/Timeline, SessionSummaryScreen
    hooks/                  # useActiveTask, useSession, useSync (lifecycle, over TinyBase); useRecurringTaskStats
    remote/                 # TaskRemoteSource interface + TodoistRemoteSource impl (the Remote Source seam)
    types.ts                # TodoistTask, SyncItem, Task, TaskExtra, Session, SubSession
    utils/                  # sortTasks, formatTime, getPriorityColor, sumSessionsDurationMs, computeRecurringTaskStats

store/                      # TinyBase store setup and persistence
  index.ts                  # Store creation, table schemas, value schemas
  queries.ts                # TinyBase query definitions (incompleteTasks, etc.)
  hooks/                    # useAndStartPersister; hooks/queries/ (useTasks, useActiveSessionsQuery)
  util/                     # formatTask (Sync item → stored Task), backfillSessionCompletionData

components/                 # Shared components
  ui/                       # Gluestack UI v2 primitives (box, hstack, progress, switch, slider, …)
  tempo/                    # "TempoDo" design-system components (MetricCard, TimerDial, VarianceChart, …)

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
One session = one continuous attempt to work on a task. Fields: `id`, `taskId`, `completedAt` (ISO, set on completion), `cancelledAt` (ISO, set on cancellation), `estimatedDuration` (snapshotted from `tasks_extra` at completion for historical reference). `completedAt` transitioning empty→set is the single completion signal (also restored by `backfillSessionCompletionData` at load for older sessions).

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
The app depends on the `TaskRemoteSource` interface (`pullChanges`, `closeTask`), not on Todoist directly — `TodoistRemoteSource` is the only implementation today (ADR 0002/0003).
- Remote → Local: `useSync().sync()` reads the persisted `syncToken`, calls `remoteSource.pullChanges(sinceToken)` (sending `"*"` when the token is empty, i.e. a first or recovery full sync), and applies the returned change set with an **upsert-only, incremental** merge — it never drops and replaces the table.
  - The merge and the new `syncToken` are written in a single `store.transaction`, so a crash can never leave the token ahead of the data it describes (`applyChangeSet` in `useSync.ts`).
  - Upsert: changed rows are `setRow`'d into `tasks`; untouched rows survive. Deletes (`isDeleted`) remove the `tasks` row **and cascade-delete its `tasks_extra` row**; `sessions` / `sub_sessions` / `distractions` are immutable history and are never touched.
  - A failed or offline pull throws before anything is written, so the last-good `tasks` / `tasks_extra` / `syncToken` are left intact.
  - Incremental syncs delete solely via the per-item `isDeleted` flag. A **successful full sync** additionally reconciles by absence (local task ids missing from the full payload are pruned); this delete-by-absence happens only on a successful full sync, never on a partial/incremental one.
  - If the server rejects a stale token (HTTP 4xx), `TodoistRemoteSource` transparently retries once with `"*"` and reports the result as a full sync; a network failure (not an `HttpError`) propagates so the caller keeps its last-good state.
- Local → Remote: only task completion is pushed back, via `remoteSource.closeTask(id)` inside `useSession().complete()`
- Local-only data: `tasks_extra`, `sessions`, `sub_sessions`, `distractions`

**Known trade-off (stale completion):** a non-recurring task completed *outside* the app arrives in one sync with `checked = true` and is then dropped from subsequent payloads. The app upserts it once (the `isCompleted` row filter hides it) and never hears about it again. If that one sync is missed, the task lingers locally as stale-incomplete until the next full resync reconciles it away.

### Provider Tree (app/_layout.tsx)
```
AuthProvider
  └─ TinyBaseProvider (store + queries)
      ├─ SyncOnMount (runs the one-time startup sync via useSyncOnMount; renders null)
      └─ GluestackUIProvider (mode="light")
          └─ ThemeProvider (react-navigation; follows colorScheme)
              └─ Slot (router)
```

There is no React Query or Zustand provider — the earlier "ReactQuery → Tasks" layering is gone.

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

### Testing
- Jest (`jest-expo` preset) + `@testing-library/react-native`. Config is inline in `package.json`; `TZ=UTC` is forced in `jest.setup.ts`.
- Tests are colocated in `__tests__/` dirs as `*.test.ts(x)`, covering `features/**`, `store/**`, `util/**` (pure utils, hooks, the remote adapter, sync). Shared harness: `createTestStore()` / `testStoreWrapper()` in `test-utils/testStore.tsx` builds a fresh in-memory store from the real schemas.
- Run: `npm test` (watch) or `npm run test:ci` (CI + coverage).

### Linting and Formatting
- ESLint with Prettier integration
- Config in `eslint.config.mjs` and `.prettierrc`
- Run: `npm run lint` (aliases `expo lint`)

### Agent docs
- Domain vocabulary: root `GLOSSARY.md`. Architecture decisions: `docs/adr/` (0001 task-state-via-hooks, 0002/0003 one-way + incremental sync). Agent workflow conventions: `docs/agents/` and the root `CLAUDE.md`.
- Local issue tracker lives under `.scratch/<feature-slug>/`.

## Known WIP / Technical Debt
- `MissionTask.tsx` still carries the retired "Mission" name (cosmetic rename deferred); the hook/context "Mission" vocabulary is otherwise gone in favor of Active Task
- `app.config.js` staging case has hardcoded "Ray Asset Tracker" app name (copy-paste from another project)
- Two-way sync is done **for duration only** — the estimated duration syncs with Todoist's native duration both ways, with the local value authoritative on pull (ADR 0004). General two-way sync is still deferred (ADR 0002): changes to task content/priority/due date don't push back to Todoist, and there is no outbound mutation queue / offline retry for the push-back (an estimate edited offline isn't retried to Todoist, but the local value survives — pull only seeds a missing estimate and never overwrites a local one).
