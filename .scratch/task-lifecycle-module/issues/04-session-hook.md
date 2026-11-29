Status: ready-for-agent
Blocked by: 01

# Session hook (`useSession`)

Spec §"Module split" (Session), §"Session transition set", §"`complete()` does
two jobs", §"`start()` ownership", §"Task-data edits". Owns the full lifecycle.
Plain hook over TinyBase (ADR 0001).

## Reads
- `activeSessionId`, `activeSubSessionId` (`useValue`)
- `isTimerPaused` (`useValue`)
- `isCompleting` — LOCAL `useState` in the hook (spec: stays local).

## Public transitions (exactly these 4)
- `start(taskId)` — sets Active Task (`activeTaskId`) + opens Session + first
  Sub-Session. (Old `startTask` = `setActiveTaskId` + `startSession`.)
- `togglePause()` — old `toggleIsTaskPaused`: paused→open new sub-session &
  clear pause; running→finish current sub-session & set paused.
- `cancel()` — old `cancelSession`: delete incomplete sub-session; if completed
  ones exist, mark session `cancelledAt` instead of deleting; clear active
  session/sub-session/pause.
- `complete(taskId)` — old `completeTask`: set `isCompleting`; close task in the
  Remote Source (`remoteSource.closeTask(id)`); write `isCompleted:true`
  locally (the private `updateTask` write); if active session, snapshot
  `completedAt` + `estimatedDuration` on the session row and finish it
  (finish running sub-session, or if paused just clear session + pause);
  clear active task; reset `isCompleting` in `finally`. **Preserve the exact
  ordering/behavior of the current `completeTask`**, including the paused-complete
  branch (user story 6) and that the API close promise is awaited at the end.

## Private helpers (NOT exported)
- `startSession`, `startSubSession`, `finishSession`, `finishSubSession`,
  `updateTask` (isCompleted write) — module-internal only.

## Notes
- Location: `features/tasks/hooks/useSession.ts`.
- Use `useDeleteIncompleteSubSessions(activeSessionId)` for cancel (as today).
- `complete()` uses the Remote Source seam (01) for `closeTask`, NOT a direct
  `authenticatedPost`.
- Lift behavior verbatim from `TasksContext`; this is a move, not a redesign.

## Done when
- Hook compiles; 4 public transitions present; helpers private; `complete`
  routes through RemoteSource. No consumer wired yet (06).
