Status: ready-for-agent

# Harden sumSessionsDuration tests

Blocked by: none

## What

Spec user stories 16 and 17 (`.scratch/test-hardening/spec.md`).

## Where

- `features/tasks/utils/__tests__/sumSessionsDurationMs.test.ts`

## Acceptance criteria

- Array variant: an in-progress session (no `end`) counts up to "now". Use fake timers.
- Table variant: 3 or more sessions sum correctly.
- Assertions follow the spec. A test that exposes a bug stays as a failing `test()`.
