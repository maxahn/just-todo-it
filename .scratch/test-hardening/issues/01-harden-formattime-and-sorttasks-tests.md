Status: resolved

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

## Comments

Done (tests only, no production changes). formatSession tests now assert hardcoded literals. They use offset-less ISO strings, which parse as local time, so they hold in any timezone. `process.env.TZ = "UTC"` in `jest.setup.ts` does not take effect at runtime. sortTasks fixtures now have unique `content`: derived variants get their own content, and the four duplicate "List of aspects to show off" entries in `TEST_TASKS.ts` are numbered. The untyped fixtures are now typed as `TodoistTask`.

These new tests fail on purpose, and each one exposes a bug:

- `formatSession › cross-day session shows the end date separated from the end time by a space`: there is no space between the end date and the end time. The output is `"Mar 15 11:00 PM - Mar 1610:00 AM"`.
- `tasks with equal priority and the same due date keep their input order`: the comparator returns `-1` for equal priority (`a.priority >= b.priority ? -1 : 1`). It never returns `0`, so the sort is not stable and swaps equal tasks.
- `tasks with equal priority and no due date keep their input order`: the same bug in the no-due-date branch.
- `sorting does not mutate the input array`: `sortByDueDateAndPriority` calls `tasks.sort(...)` in place and reorders the caller's array.
