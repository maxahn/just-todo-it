Status: ready-for-agent
Blocked by: 01, 02

# Sync hook (`useSync` + `useSyncOnMount`)

Spec §"Module split" (Sync), §"Mount-time sync". Plain hook over TinyBase.

## Interface
- `isSyncing: boolean` — read via `useValue("isSyncing")` (the value added in 02).
- `sync(): Promise<void>` — inbound fetch-and-replace through the Remote Source:
  set `isSyncing` true, `const rows = await remoteSource.fetchTasks()`,
  `store.setTable(TASK_TABLE_ID, rows)`, reset `isSyncing` false in `finally`.
  (Behaviorally identical to today's `fetchAndSync(() => syncTasksFromApi(store), setIsSyncing)`.)

## Companion
- `useSyncOnMount()` — runs `sync()` exactly once on app start (replaces the
  provider's mount `useEffect`). Guard so it fires once per store mount.

## Notes
- Location: `features/tasks/hooks/useSync.ts`.
- `isSyncing` is now a store value, so set it with `store.setValue("isSyncing", …)`
  rather than a React setter. The existing `fetchAndSync` util can be reused by
  passing a store-backed setter, or inline the try/finally — either is fine.
- Keep drop-and-replace inbound behavior (ADR 0002 notes the robustness gap is
  deferred).

## Done when
- `useSync` + `useSyncOnMount` compile and preserve current sync behavior.
  Wiring into layout/screens happens in 06.
