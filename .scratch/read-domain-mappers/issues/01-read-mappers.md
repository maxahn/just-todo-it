Status: ready-for-agent

# Read-side row→domain mappers

Spec §"New module: read-side mappers". The one new seam for this feature: the
read-side twins of `formatTask`.

## What

Add pure mapper functions that turn a raw TinyBase row into its domain object,
mirroring `formatTask` on the write side.

## Where

- New module beside the write seam: `store/util/rowToDomain.ts` (or one file per
  mapper in `store/util/`), exporting:
  - `rowToTask(row): Task`
  - `rowToTaskExtra(row): TaskExtra`
  - `rowToSession(row): Session`
  - `rowToSubSession(row): SubSession`
- Each takes a raw TinyBase row (`Record<string, Cell>`) and applies the
  defaulting the domain type implies:
  - `dueIsRecurring` missing/falsey → `false`
  - `distractionCount` missing → `0`; `taskCompleted` missing → `false`
  - `estimatedDuration` missing → `25` (the schema default)
  - optional string cells absent → `undefined`
- No `is_deleted` handling here (read side only).

## Acceptance criteria

- Four mappers exported, each returning a fully-typed domain object with no `as`
  casts inside.
- Given a representative row fixture, each mapper returns the expected domain
  object (full-object assertion).
- Defaulting cases covered: missing optional cells, falsey booleans, the
  estimated-duration default.

## Notes

Pure functions only — no store, no hooks. This is the exact read-side mirror of
`formatTask` (ADR 0003); keep it adjacent in `store/util/` so both translation
directions are discoverable together. Tests ship with this ticket (see spec
§Testing: templated on `formatTask.test.ts`).
