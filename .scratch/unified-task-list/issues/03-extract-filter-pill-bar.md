Status: ready-for-agent
Type: task
Blocked by: 01

# Extract reusable filter pill bar component

Pull the inline pill filter UI out of `UpNextSection.tsx` into its own component. It accepts:
- `filters`: array of `{ key, label }` options
- `activeFilter`: the currently selected filter key
- `onFilterChange`: callback when a filter is tapped

Add the fourth filter option `{ key: "all", label: "All" }` to the `FILTERS` array.

The component lives in `features/tasks/components/`. The existing pill styling (active: `bg-primary-500` + white text, inactive: `bg-background-200` + gray text) stays the same.

Update `UpNextSection` to use the extracted component instead of its inline pills.

## Context
- Spec: `.scratch/unified-task-list/spec.md`
- Current inline pills: `features/tasks/components/UpNextSection.tsx` lines 35-55
- `DateFilter` type now includes `"all"` (ticket 01, already merged)
