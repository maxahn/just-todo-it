# BUG: Unreachable 304 status branch in authenticatedFetch

Status: ready-for-agent
Severity: low
Found: 2026-11-27 (test suite setup)

## Location

`features/authentication/util/authenticatedFetch.ts:24`

## Description

The function checks `response.ok` (line 18) before checking specific status codes (line 24). HTTP 304 (Not Modified) has `response.ok === false` because `ok` is only true for 200–299. The 304 check on line 24 is unreachable — the error on line 19 throws first.

```typescript
if (!response.ok) {                          // line 18 — 304 hits this
  throw new Error(response.statusText || …); // line 19 — throws here
}
const status = response.status;
if (status === 204 || status === 205 || status === 304) { // line 24 — 304 never reaches here
  return;
}
```

204 and 205 work correctly (they are 2xx, so `ok` is true).

## Reproduction

1. Mock `fetch` to return a `Response` with `status: 304`
2. Call `authenticatedFetch("/tasks", undefined, "token")`
3. The call throws instead of returning `undefined`

Confirmed by test: `features/authentication/util/__tests__/authenticatedFetch.test.ts`

## Fix

Either remove the `304` from the status check (it's dead code), or move the no-body status check before the `ok` check:

```typescript
const status = response.status;
if (status === 204 || status === 205 || status === 304) {
  return;
}
if (!response.ok) {
  throw new Error(response.statusText || "Network response was not ok");
}
return response.json() as Promise<T>;
```

Which fix depends on whether 304 responses are expected from the Todoist API. If not, just remove `304` from the condition.

## Comments
