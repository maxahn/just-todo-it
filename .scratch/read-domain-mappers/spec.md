Status: ready-for-agent

# Read-side row→domain mappers (mirror of `formatTask`)

## Problem Statement

The incremental-sync work gave **ingest** exactly one typed translation point: `formatTask(item: SyncItem): Task` turns a wire item into the stored `Task` shape, in one place, covered by one test. The **read** side has no symmetric seam. Every consumer that pulls a row, cell, or value out of TinyBase casts it straight into a domain type with `as` / `as unknown as`:

- the sorted-task list casts each result row to `Pick<Task, "dueDate" | "priority">`;
- the timer component casts `useRow(...)` results to `Task`, `TaskExtra`, and `SubSession`;
- the Session hook reads a raw cell as `number | undefined` and a value as `string`.

An `as` cast asserts a shape the compiler never checks. Store-schema vs domain-type drift therefore stays silent — and that drift already exists. Concretely: `formatTask` writes `parentId`, `assigneeId`, and `assignerId`, but the `tasks` table schema in the store declares none of those columns, so TinyBase drops them and every read of those fields silently returns `undefined`. The schema also carries `durationAmount` / `durationUnit`, which the domain `Task` no longer has. Nobody finds out at compile time because the casts paper over the gap.

A maintainer cannot change a store column or a domain field with any confidence that the reads still line up, and the read hooks cannot be unit-tested without mounting a live store.

## Solution

Add read-side mappers that mirror `formatTask` — one typed translation point per entity, turning a raw TinyBase row into a domain object: `rowToTask`, `rowToTaskExtra`, `rowToSession`, `rowToSubSession`. The query/read hooks return domain objects built through these mappers instead of handing back raw result rows for consumers to cast. The `as` / `as unknown as` casts disappear from consumers; row↔domain drift is caught in one place per entity, symmetric with the write seam; and each read hook becomes unit-testable with plain row fixtures and no live store.

This is a structural change with no user-visible behavior difference — the same data reaches the same screens, now through a checked seam.

## User Stories

1. As a maintainer, I want one typed function per entity that turns a stored row into its domain object, so that there is a single place where read-time translation happens, mirroring `formatTask` on the write side.
2. As a maintainer, I want the sorted-incomplete-tasks read to return domain `Task` objects (or the subset it sorts on) rather than raw result rows, so that the sort comparator is fed a checked shape instead of a cast one.
3. As a maintainer, I want the active-sub-session reads consumed by the timer to come back as `SubSession` domain objects, so that the breakdown and duration math stop casting `useRow`/`useResultTable` output.
4. As a maintainer, I want the Session hook to read estimated duration and the active-session id through typed accessors rather than inline `as` casts, so that a schema change surfaces at that accessor.
5. As a maintainer, I want every `as` / `as unknown as` cast that exists only to turn a TinyBase row/cell/value into a domain type removed from consumers, so that no consumer asserts an unchecked shape.
6. As a maintainer, I want the mapper to be the single place where store-column names and domain-field names are reconciled, so that drift like the missing `parentId` / `assigneeId` / `assignerId` columns is caught once rather than silently returning `undefined` everywhere.
7. As a maintainer, I want the known drift surfaced by this work recorded or fixed (the three ingest-only fields with no matching column, and the stale `durationAmount` / `durationUnit` columns), so that the write seam and the store schema actually agree.
8. As a maintainer, I want the read mappers to live beside `formatTask` in the store util layer, so that the write and read translation seams are discoverable together.
9. As a future agent, I want each read hook to be exercisable with a constructed row fixture and no mounted store, so that I can characterize read behavior cheaply.
10. As a user, I want the task list, current-task screen, and timer to show exactly the same data as before, so that this change is invisible to me.
11. As a maintainer, I want this to complete the intent of the 2026-11-27 store-consolidation candidate — callers import domain-returning hooks and never reach through to TinyBase row/cell APIs or table ids directly.

## Implementation Decisions

### New module: read-side mappers (the one new seam)

Add a mapper module in the store util layer, beside `formatTask`, exporting pure functions:

- `rowToTask(row): Task`
- `rowToTaskExtra(row): TaskExtra`
- `rowToSession(row): Session`
- `rowToSubSession(row): SubSession`

Each takes a raw TinyBase row (a `Record` of cells) and returns the domain object, applying the same defaulting the domain type implies (e.g. `dueIsRecurring` falsey→`false`, `distractionCount` missing→`0`, `estimatedDuration` missing→the 25-minute default already encoded in the schema). These are the read-side twins of `formatTask`; `is_deleted`-style concerns do not apply here.

### Hooks return domain objects, not raw rows

- The sorted-incomplete-tasks hook builds domain objects via `rowToTask` and feeds the comparator the checked shape, rather than casting each result row inline.
- The active-sub-session reads used by the timer return `SubSession[]` / a `SubSession`-keyed structure via `rowToSubSession`.
- The Session hook's inline reads (estimated duration cell, active-session value) go through typed accessors so the `as` casts leave the hook body.

Consumers (the task list, the timer component, the Session hook) import the domain-returning hooks/mappers and stop casting.

### Drift reconciliation

The mappers make the store-schema vs domain-type gap explicit. As part of this work:

- Either declare the missing `tasks` columns (`parentId`, `assigneeId`, `assignerId`) in the store schema so the fields `formatTask` writes actually persist and read back, **or** remove them from the write seam and domain type if they are genuinely unused — decided by whether any consumer needs them (the task list sort does not; confirm no other reader does before dropping).
- Remove the stale `durationAmount` / `durationUnit` columns from the store schema, since the domain `Task` has dropped them (they are already commented out of the type).

Record the resolution in the store/schema docs if a column is added or removed.

### No behavior change

Sorting order, which tasks are shown, and all timer math are unchanged. This is a translation-seam insertion, not a feature change.

## Testing Decisions

- **What a good test is here:** one that exercises external behavior at the mapper seam — give a constructed row fixture, assert the domain object — never asserting how a hook reads cells internally. This mirrors how `formatTask` is tested.
- **Modules tested:** the four read mappers (`rowToTask`, `rowToTaskExtra`, `rowToSession`, `rowToSubSession`), each with plain row fixtures. Cover the defaulting cases (missing optional cells, falsey booleans, the estimated-duration default) the way the `formatTask` test covers null `due`, null refs, and `checked`→`isCompleted`.
- **Highest seam, ideally one:** the pure mapper module. Because the hooks become thin wrappers that call a mapper, testing the mappers directly covers the translation; the hooks themselves need no new harness here.
- **Prior art:** `store/util/__tests__/formatTask.test.ts` is the exact template — construct one representative input, assert the full mapped object, then add focused cases for each defaulting/edge rule. `store/hooks/queries/__tests__/useTasks.test.tsx` shows the existing query-hook test setup if a hook-level assertion is wanted on top.

## Out of Scope

- The in-memory hook harness and Session/timer hook tests — those belong to the close-active-session and timer-module specs.
- Changing what fields the domain types contain beyond the drift reconciliation named above (no new product fields like comment counts).
- Any change to the write seam (`formatTask`) other than the drift reconciliation it is paired with.
- Collapsing the close-session ritual (#3) and lifting the timer (#4), which build on these typed reads.

## Further Notes

- This spec implements Candidate 2 of the 2026-12-06 architecture review and finishes the intent of Candidate 2 from the 2026-11-27 review (callers never touch TinyBase row/cell APIs directly).
- Recommended order places this first: the typed reads it introduces are consumed by the close-active-session and timer-module efforts.
- The mappers are the read-side mirror of `formatTask` (ADR 0003). Keeping them adjacent in the store util layer is deliberate so a future reader sees both translation directions in one place.
