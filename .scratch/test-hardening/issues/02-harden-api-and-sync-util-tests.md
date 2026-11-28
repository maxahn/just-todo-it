Status: resolved

# Harden authenticatedPost, syncTasksFromApi and fetchAndFormatTasksFromApi tests

Blocked by: none

## What

Spec user stories 14, 15 and 18 (`.scratch/test-hardening/spec.md`).

## Where

- `features/authentication/util/__tests__/authenticatedPost.test.ts`
- `store/util/__tests__/syncTasksFromApi.test.ts`
- `store/util/__tests__/fetchAndFormatTasksFromApi.test.ts`

## Acceptance criteria

- authenticatedPost: an error response, a missing body, and the full header merge (Content-Type from Post plus Authorization from Fetch).
- syncTasksFromApi: a fetch rejection and an empty result.
- fetchAndFormatTasksFromApi: a non-null `deadline` is mapped, and a pagination failure partway through is handled.
- Assertions follow the spec. A test that exposes a bug stays as a failing `test()`.

## Comments

Tests added (no production code changed):

- authenticatedPost: error response with status text, error response without status text (generic message), no body + 204 resolves undefined, full header merge (Content-Type + Authorization from stored token + caller header), missing token rejects without calling the API. All pass.
- syncTasksFromApi: fetch rejection leaves previously synced tasks untouched (passes); empty result clears tasks table but leaves sessions untouched (FAILS). Uses a real TinyBase store.
- fetchAndFormatTasksFromApi: non-null deadline mapped (FAILS); later-page failure rejects rather than returning a partial table (passes).

Intentionally failing tests (bugs exposed):

1. `store/util/__tests__/syncTasksFromApi.test.ts` — "an empty result clears the tasks table but leaves sessions untouched". TinyBase `setTable(id, {})` is a no-op (verified on both `createStore` and `createMergeableStore`), so when Todoist returns zero tasks (e.g. all completed elsewhere) the stale tasks stay in the store forever.
2. `store/util/__tests__/fetchAndFormatTasksFromApi.test.ts` — "non-null deadline maps to deadlineDate and deadlineLang". `formatTask` never maps `TodoistTask.deadline`, so `Task.deadlineDate` / `deadlineLang` are always undefined even though the type and the store schema declare them.
