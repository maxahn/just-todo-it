Status: resolved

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

## Comments

Done. Installed `@testing-library/react-native@^14.1.0` plus its required peer `test-renderer@^1.3.1` (legacy-peer-deps does not auto-install peers). Tests in `features/tasks/contexts/__tests__/TasksContext.test.tsx`.

Intentionally failing tests (bugs exposed):

- `startTask › starting another task ends the previously active session instead of orphaning it`: `startTask` never ends the previous session, so its sub-session keeps no `end` and runs forever.
- `completeTask › when the Todoist API call fails › the task is not shown as completed`: `completeTask` sets `isCompleted: true` optimistically and never rolls it back when `authenticatedPost` rejects.
- `completeTask › when the Todoist API call fails › the task stays the active task`: same missing rollback; `activeTaskId` is cleared to `""` even though the close failed.

Harness: `@/test-utils/tasksProviderHarness` (outside `__tests__`, so Jest does not collect it). Import it before production modules: it mocks `authenticatedPost` / `syncTasksFromApi` (exported as `mockAuthenticatedPost` / `mockSyncTasksFromApi`) and silences console.log.
`const h = await renderTasksProvider(); await act(() => h.ctx().startTask("t1")); expect(h.store.getValue("activeTaskId")).toBe("t1");` Call `ctx()` again after each `act()`. For hook tests without the provider, use `createTestStore()` for a fresh `{ store, queries }` with the app schemas.
