Status: resolved
Blocked by: 02, 03, 05

# Retire dead code + update reference docs

## What

Remove the drop-and-replace machinery now that nothing uses it, and update the reference docs to describe incremental sync.

## Where

- Delete `store/util/syncTasksFromApi.ts` and its test (already unused by `useSync` — only its own test referenced it).
- Delete `store/util/fetchAndFormatTasksFromApi.ts` (the `fetchAllTasks` REST pager + `order = index` wrapper) once `pullChanges` has taken over and `formatTask` has been extracted (ticket `02`). Move/retire its test (`fetchAndFormatTasksFromApi.test.ts`) — the translation cases move to the `formatTask` test.
- Confirm nothing imports `fetchTasks` or the deleted utils (grep after deletion).
- `docs/CLAUDE.md` — rewrite the "Data Sync (One-Way...)" section: Remote → Local is now `pullChanges` + incremental upsert-only merge with a persisted `syncToken`, not drop-and-replace. Update the `isSyncing`/values list to include `syncToken`. Remove the "Task sort happens during API sync" WIP bullet (fixed by ticket `05`). Note the known stale-completion trade-off.
- `README.md` — update if it describes sync behaviour.

## Acceptance criteria

- `syncTasksFromApi` and `fetchAndFormatTasksFromApi` (and their obsolete tests) are gone; `formatTask` survives in its own module with coverage.
- No dangling imports; `npm run lint` and `npm run test:ci` pass.
- `docs/CLAUDE.md` describes incremental `/sync`, the `syncToken` value, and the upsert-only invariant; stale WIP bullet removed.
- Cross-check: GLOSSARY "Remote Source"/"Sync Token" and ADR 0002/0003 already updated (done during design) still match the shipped code.

## Comments

- 2026-11-29 — Resolved in 2e43c04: deleted `syncTasksFromApi`/`fetchAndFormatTasksFromApi` + obsolete tests and the orphaned old `sortByDueDateAndPriority`; `docs/CLAUDE.md` rewritten for incremental sync (banned term "cursor" removed in 1850103). README left as-is (its one-way statement stays accurate). No dangling imports.
