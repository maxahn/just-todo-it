Status: ready-for-agent

# Harden formatTime and sortTasks tests

Blocked by: none

## What

Spec user stories 10–13 (`.scratch/test-hardening/spec.md`).

## Where

- `features/tasks/utils/__tests__/formatTime.test.ts`
- `__tests__/sortTasks.test.ts` (+ `__tests__/TEST_TASKS.ts` fixtures)

## Acceptance criteria

- formatTime cross-day test uses a hardcoded expected string. It must not re-derive the output with the source logic.
- sortTasks fixtures have unique `content` so that order assertions mean something.
- New sortTasks cases: an empty array, a single element, and stability when priority and date are equal.
- A sortTasks test asserts that the input array is not mutated, which is the spec-correct behavior.
- Assertions follow the spec. A test that exposes a bug stays as a failing `test()`.
