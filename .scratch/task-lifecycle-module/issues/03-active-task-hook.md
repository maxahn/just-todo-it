Status: ready-for-agent
Blocked by: none

# Active Task hook (`useActiveTask`)

Spec §"Module split" (Active Task). A plain hook reading TinyBase directly —
NO context/provider (ADR 0001).

## Interface (exactly 3 members)
- `activeTaskId: string` — read via `useValue("activeTaskId")`.
- `setActiveTask(id: string): void` — selection only, NO session.
  `store.setValue("activeTaskId", id)`.
- `updateTaskExtra(id: string, update: TaskExtraUpdate): void` — edit local
  metadata (e.g. Estimated Duration). `store.setPartialRow(TASK_EXTRA_TABLE_ID,
  id, update)`.

## Notes
- Suggested location: `features/tasks/hooks/useActiveTask.ts`.
- Lift logic verbatim from `TasksContext` (`setActiveTaskId`, `updateTaskExtra`).
- `updateTask` does NOT belong here (spec: it becomes a private write inside
  Session.complete).

## Done when
- Hook compiles, reads/writes correct store value/row. No consumer wired yet (06).
