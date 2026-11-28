Status: ready-for-agent

# TasksContext test harness + startTask / completeTask tests

Blocked by: none

## What

Install `@testing-library/react-native` as a devDependency. Build a reusable harness that renders `TasksProvider`, then use it to cover spec user stories 1–3 (`.scratch/test-hardening/spec.md`).

## Where

- `package.json` / `package-lock.json` (devDependency, `npm install` respects `.npmrc` legacy-peer-deps)
- `features/tasks/contexts/__tests__/TasksContext.test.tsx` (new)
- A shared harness module that tickets 05, 06 and 07 will import. Jest must not collect it as a test file: anything under `__tests__/` matches testMatch, so add a `testPathIgnorePatterns` entry or keep it outside `__tests__`.

## Details

- Use a real in-memory TinyBase store (`createStore()`, plus queries if the provider needs them) wrapped in the tinybase `Provider`. Mock the API modules (`authenticatedPost`, sync) with `jest.mock()`.
- Use a test consumer component that exposes the context value so tests can call methods and assert on store state.
- Do not change production code.

## Acceptance criteria

- startTask creates a new session for the task, and the previously active session is ended rather than orphaned.
- completeTask: when the API call fails, local state rolls back and the task is not shown as completed.
- completeTask with no active session succeeds.
- A test that exposes a bug stays as a failing `test()`.
