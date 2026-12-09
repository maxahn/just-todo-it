Status: resolved
Type: task

# Add "all" filter to data layer

Extend `DateFilter` to include `"all"`. Update `isDueInRange` so `"all"` returns all incomplete tasks (dated and undated). Change overdue logic so overdue tasks appear in every filter, not just "today".

## Seam
`useFilteredIncompleteTasks` hook in `store/hooks/queries/useDashboard.ts`.

## Answer
Completed in TDD loop. `DateFilter` extended, `isDueInRange` updated, 5 tests added to `useDashboard.test.tsx`. All passing.
