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
    tasks.tsx               # Sorted task list
    current-task/
      index.tsx             # Active task detail — estimate, start, complete
      timer.tsx             # Countdown timer with session tracking
    summary/index.tsx       # Completed tasks summary (today, this week, etc.)
    player.tsx              # User profile / settings — API key update, DB viewer

features/                   # Domain logic, grouped by feature
  authentication/           # AuthProvider context, secure-store token, fetch wrappers
  configuration/            # Default config values
  tasks/
    components/             # TaskCard, MissionTask, Stopwatch, TaskTimer
    contexts/TasksContext   # Central context — active task, sessions, CRUD, sync
    hooks/                  # useTasksAndSessions, useCompleteTaskMutation, useTaskQuery, etc.
    types.ts                # TodoistTask, Task, TaskExtra, Session, SubSession
    utils/                  # sortTasks, formatTime, formatUnit, getPriorityColor, sumSessionsDurationMs

store/                      # TinyBase store setup and persistence
  index.ts                  # Store creation, table schemas, value schemas
  queries.ts                # TinyBase query definitions (incompleteTasks, etc.)
  hooks/                    # useAndStartPersister, useActiveSessionsQuery, useTasks
  util/                     # syncTasksFromApi, fetchAndFormatTasksFromApi

components/                 # Shared components
  ui/                       # Gluestack UI primitives (button, modal, text, etc.)

hooks/                      # App-wide hooks (useColorScheme, useAppStateChange, useThemeColor)
constants/                  # Colors.ts
util/                       # Date formatting, localStorage helpers
```

## Data Model (TinyBase Tables)

### `tasks` — Todoist tasks synced from API
Rows keyed by Todoist task ID. Fields: `id`, `content`, `description`, `priority` (1-4, 4 is highest in Todoist), `dueDate`, `dueIsRecurring`, `dueString`, `order`, `isCompleted`, `createdAt`, `projectId`, `sectionId`, `url`, etc.

### `tasks_extra` — Local-only task metadata
Rows keyed by task ID. Fields: `estimatedDuration` (minutes, default 25), `anxietyLevel`, `difficulty`. These are user-entered and do not sync back to Todoist.

### `sessions` — Work sessions
One session = one continuous attempt to work on a task. Fields: `id`, `taskId`.

### `sub_sessions` — Timer segments within a session
Pausing the timer ends the current sub-session; resuming starts a new one. Fields: `id`, `sessionId`, `start` (ISO), `end` (ISO), `distractionCount`, `taskCompleted`.

### `distractions` — Distraction log entries
Fields: `id`, `sessionId`, `timestamp`.

### TinyBase Values (global state)
- `activeTaskId` — currently selected task
- `activeSessionId` — current work session
- `activeSubSessionId` — current timer segment
- `isTimerPaused` — whether timer is paused

## Key Concepts

### Task Lifecycle
1. Tasks sync from Todoist API → stored in `tasks` table
2. User views sorted (by due date + priority) incomplete tasks
3. User selects a task → becomes `activeTaskId`
4. User sets estimated duration (stored in `tasks_extra`)
5. User starts timer → creates a `session` and first `sub_session`
6. Pausing → ends current `sub_session`; resuming → starts new `sub_session`
7. Completing → marks done locally + sends POST to Todoist API, finishes session
8. Cancelling → deletes session and all its sub-sessions, returns to task view

### Data Sync (One-Way)
- Todoist → Local: `syncTasksFromApi()` fetches all tasks, sorts them, and replaces the `tasks` table
- Local → Todoist: Only task completion is synced back (POST to close task)
- Local-only data: `tasks_extra`, `sessions`, `sub_sessions`, `distractions`

### Provider Tree (app/_layout.tsx)
```
AuthProvider
  └─ TinyBaseProvider (store + queries)
      └─ QueryClientProvider
          └─ TasksProvider (TasksContext — the main state orchestrator)
              └─ GluestackUIProvider (dark mode)
                  └─ ThemeProvider
                      └─ Slot (router)
```

`TasksProvider` is the central orchestrator — it owns session lifecycle, task CRUD, sync, and exposes everything through `useTasksAndSessions()`.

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
- `console.log` left in `TasksContext.tsx` (line 185)
- `getIsActive` always returns `false`, `getTotalSessionsDuration` returns `0`, `removeSession` is a no-op — these are stubbed out in the context
- Task sort happens during API sync but query only filters by `isCompleted`; sort order relies on Todoist `order` field after initial sort
- The file is named `useActiveMission.ts` but exports `useTasksAndSessions` (renamed but file not renamed)
- `app.config.js` staging case has hardcoded "Ray Asset Tracker" app name (copy-paste from another project)
- No tests beyond the default Jest setup
- Two-way sync not implemented — changes to task content/priority/due date don't push back to Todoist
