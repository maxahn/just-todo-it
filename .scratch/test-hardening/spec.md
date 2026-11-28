# Test Hardening Spec

Status: ready-for-agent

## Problem Statement

The test suite has significant gaps: the most critical business logic (session lifecycle, task completion, timer pause/resume) has zero test coverage, existing tests are shallow and biased towards passing, and several known bugs are only partially captured. A developer changing TasksContext or the session query hooks today has no safety net — regressions ship silently.

## Solution

Write thorough, spec-driven tests that assert correct domain behavior regardless of whether the current implementation satisfies them. New tests cover the untested TasksContext provider and store query hooks. Existing tests are hardened by fixing passing-biased assertions and adding domain-realistic edge cases. Tests that expose bugs are kept as regular failing `test()` calls — not `test.failing()` — consistent with the project's convention of using red CI as an intentional signal for known bugs.

## User Stories

1. As a developer, I want tests for `startTask` that verify a new session is created and the previous active session is properly handled, so that I catch orphaned-session bugs before they reach users.
2. As a developer, I want tests for `completeTask` that assert local state rolls back when the Todoist API call fails, so that the UI never shows a task as completed when it isn't.
3. As a developer, I want tests for `completeTask` with no active session, so that I know the completion path works even when the user completes a task outside the timer flow.
4. As a developer, I want tests for `cancelSession` that verify all sub-sessions are deleted even when created between renders, so that I catch the race condition where React state snapshots miss recent sub-sessions.
5. As a developer, I want tests for `toggleIsTaskPaused` covering running → paused → resumed, so that the sub-session lifecycle (end current, start new) is verified end to end.
6. As a developer, I want tests for `finishSession` with no active sub-session, so that I know the error path is explicit rather than silently corrupting state.
7. As a developer, I want spec-based tests for the stub methods (`getIsActive`, `getTotalSessionsDuration`, `removeSession`) that assert expected domain behavior, so that the stubs are documented as known gaps that fail until implemented.
8. As a developer, I want tests for `useActiveSessionsQuery` and `useActiveSubSessionsQuery` that verify correct filtering by task/session ID, so that query logic regressions are caught.
9. As a developer, I want a test that exposes the query ID collision in `useActiveSubSessionsQuery` (reuses `activeTaskSessions` prefix instead of `activeTaskSubSessions`), so that the bug is caught in CI.
10. As a developer, I want the `formatTime` cross-day test rewritten with a hardcoded expected string instead of re-implementing source logic, so that real formatting bugs (like the missing space) are caught instead of masked.
11. As a developer, I want `sortTasks` test fixtures to have unique `content` strings, so that order assertions are meaningful and not tautologically true.
12. As a developer, I want `sortTasks` tests for empty arrays, single-element arrays, and equal-priority-equal-date stability, so that edge cases in the comparator are covered.
13. As a developer, I want a `sortTasks` mutation test that verifies whether the input array is mutated, so that callers relying on immutability aren't surprised.
14. As a developer, I want `authenticatedPost` tests for error responses, missing body, and the full header merge chain (Content-Type from Post + Authorization from Fetch), so that the two happy-path tests aren't the only coverage.
15. As a developer, I want `syncTasksFromApi` tests for fetch rejection and empty result, so that the single wiring-only test isn't the only coverage.
16. As a developer, I want `sumSessionsDuration` (array variant) tested with an in-progress session (no `end`), so that parity with the table variant's coverage is achieved.
17. As a developer, I want `sumSessionsDurationTable` tested with 3+ sessions, so that the accumulator pattern is proven correct at scale (contrasting with the array variant's known bug).
18. As a developer, I want `fetchAndFormatTasksFromApi` tested with non-null `deadline` fields and partial pagination failure, so that unmapped fields and error paths are covered.

## Implementation Decisions

- **New dependency**: Install `@testing-library/react-native` as a devDependency for rendering TasksContext and query hook tests.
- **Two testing seams**: (1) Exported utility functions tested via direct calls. (2) React context/hook boundary tested by rendering the provider with a test consumer component that calls context methods and asserts state. No testing of private functions or internal implementation details.
- **TasksContext test approach**: Mount `TasksProvider` with a mocked TinyBase store and mocked API dependencies. Use a test consumer component that exposes context methods and state for assertions. Do not extract business logic into separate pure functions — test the provider as the integration point it is.
- **Spec-driven assertions**: Tests assert what the domain rules say should happen (per GLOSSARY.md definitions of Session, Sub-Session, Completion Time, etc.), not what the code currently does. A failing test is a documented bug, not a test to fix.
- **Failing test convention**: Use regular `test()` for tests that expose bugs. This matches the existing project convention (bugs #02, #03, #05, #06 all use regular `test()` calls that fail in CI).
- **No refactoring**: The production code is not changed as part of this effort. Tests are written against the current interface, and failures expose bugs for future fix passes.

## Testing Decisions

- **What makes a good test**: Tests assert externally observable behavior at the seam boundary. For utilities, that means input → output. For the context provider, that means calling a method and asserting the resulting state/side effects visible to consumers. Tests do not assert internal implementation details (which internal function was called, how many times `store.setRow` was invoked, etc.) except where the side effect IS the observable behavior (e.g., verifying a row was added to the store is valid because the store is the external state).
- **Modules tested**:
  - `features/tasks/contexts/TasksContext.tsx` (new)
  - `store/hooks/queries/useActiveSessionsQuery.ts` (new)
  - `features/tasks/utils/formatTime.ts` (hardened)
  - `__tests__/sortTasks.test.ts` (hardened)
  - `features/authentication/util/authenticatedPost.ts` (hardened)
  - `store/util/syncTasksFromApi.ts` (hardened)
  - `features/tasks/utils/sumSessionsDurationMs.ts` (hardened)
  - `store/util/fetchAndFormatTasksFromApi.ts` (hardened)
- **Prior art**: Existing tests in `features/tasks/utils/__tests__/` and `store/util/__tests__/` establish the patterns — Jest with `jest.fn()` mocks, module mocks via `jest.mock()`, `jest.useFakeTimers()` for time-dependent tests, global fetch mock in `jest.setup.ts`.
- **File organization**: Colocated `__tests__/` directories next to source files, matching existing convention.

## Out of Scope

- **Auth layer tests**: `AuthProvider`, `useAuth`, `AuthTokenForm` are deferred — simpler and lower-risk than task/session logic.
- **Presentational component tests**: `TaskCard`, `Stopwatch`, `TaskTimer`, `MissionTask` are skipped — they are UI-only with no business logic worth testing independently.
- **Bug fixes**: This spec writes tests that expose bugs; it does not fix them. Bug fixes are tracked separately in `.scratch/bugs/`.
- **Production code refactoring**: No changes to source code. Tests target the current public interface.
- **Defensive edge cases**: No testing for NaN, negative numbers, malformed inputs, or other scenarios that cannot occur through normal app usage. Only domain-realistic edge cases are covered.
- **"Mission" terminology cleanup**: The naming inconsistency (`useActiveMission.ts` exporting `useTasksAndSessions`, `MissionTask.tsx`, error referencing `ActiveTaskProvider`) is noted for a future GLOSSARY.md update but not addressed here.

## Further Notes

- The existing 5 failing tests (bugs #02, #03, #05, #06) and 2 todo tests (bugs #01, #04) remain unchanged. New tests will add additional failures for newly discovered bugs (e.g., completeTask no-rollback, cancelSession race condition, query ID collision, formatTime missing space, stub methods unimplemented).
- The `console.log` at `TasksContext.tsx:184` is a known code quality issue but not a testing concern.
- Domain terms used throughout this spec follow the definitions in `GLOSSARY.md`: Session, Sub-Session, Completion Time, Occurrence, Estimated Duration.
