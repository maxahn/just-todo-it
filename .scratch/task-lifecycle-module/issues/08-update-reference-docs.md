Status: ready-for-agent
Blocked by: none

# Update the project reference doc

Spec §"Documentation". `docs/CLAUDE.md` describes a provider tree and WIP stubs
that become false after this refactor.

## Changes to `docs/CLAUDE.md`
- Provider Tree diagram: remove `TasksProvider` level; note state now lives in
  the `useActiveTask` / `useSession` / `useSync` hooks over TinyBase (point to
  ADR 0001). Remove the "TasksProvider is the central orchestrator" sentence.
- Known WIP / Technical Debt: remove the now-stale bullets — the `console.log`
  in `TasksContext.tsx`, the `getIsActive`/`getTotalSessionsDuration`/
  `removeSession` stubs, and the `useActiveMission.ts` file-name bullet (file is
  gone).
- Project Structure: update `contexts/TasksContext` line and the
  `useTasksAndSessions` hook mention to the three new hooks + remote source.
- TinyBase Values list: add `isSyncing`.
- Task Lifecycle / Data Sync prose: align with the new module names and the
  Remote Source seam (fetch-and-replace via `TaskRemoteSource`).

## Done when
- No reference to `TasksProvider`/`TasksContext`/`useActiveMission`/the removed
  stubs remains in `docs/CLAUDE.md`; diagram + values list match final code.
