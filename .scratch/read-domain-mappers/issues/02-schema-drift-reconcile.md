Status: ready-for-agent

# Reconcile store-schema vs domain-type drift

Spec §"Drift reconciliation". The mappers make the gap between what `formatTask`
writes and what the `tasks` schema declares explicit; close it.

## What

Make the `tasks` store schema and the domain `Task` type agree, so no field is
silently dropped on write or silently `undefined` on read.

## Where

- `store/index.ts` (`tasks` table schema) and `features/tasks/types.ts` (`Task`).
- **Ingest-only fields with no column:** `formatTask` writes `parentId`,
  `assigneeId`, `assignerId`, but the `tasks` schema declares none of them, so
  TinyBase drops them. Decide per field:
  - Declare the column in the schema if any reader needs it, **or**
  - Remove it from `formatTask` and `Task` if genuinely unused. Confirm no
    consumer reads it first (the task-list sort does not).
- **Stale columns:** remove `durationAmount` / `durationUnit` from the `tasks`
  schema — the domain `Task` has already dropped them (commented out).

## Acceptance criteria

- Every field `formatTask` writes either has a matching `tasks` column or is
  removed from both the write seam and the domain type.
- `durationAmount` / `durationUnit` are gone from the schema.
- Round-trip holds: a value written via `formatTask` reads back through
  `rowToTask` unchanged (add/extend a test asserting this for the previously
  dropped fields).

## Notes

This is the latent bug the `as` casts were hiding. Record any column add/remove
in the store/schema reference docs. Can proceed in parallel with `01`, but the
round-trip assertion depends on `01`'s `rowToTask`.
