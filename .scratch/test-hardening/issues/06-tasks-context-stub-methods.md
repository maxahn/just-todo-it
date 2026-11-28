Status: ready-for-agent

# TasksContext stub method spec tests

Blocked by: 04

## What

Spec user story 7 (`.scratch/test-hardening/spec.md`). Use the harness from ticket 04.

## Where

- `features/tasks/contexts/__tests__/TasksContext.stubs.test.tsx` (new file)

## Acceptance criteria

- `getIsActive`, `getTotalSessionsDuration` and `removeSession` each have tests asserting the expected domain behavior (see GLOSSARY.md). These fail against the current stubs, and that is intended.
