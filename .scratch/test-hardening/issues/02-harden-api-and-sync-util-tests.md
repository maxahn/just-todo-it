Status: ready-for-agent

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
