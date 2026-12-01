Status: resolved
Blocked by: 03

# Full-sync reconcile-by-absence + recovery triggers

## What

Two convergence mechanisms layered on top of the merge: (a) when a sync is a *full* sync, prune local tasks the authoritative payload didn't include; (b) force a full sync on account change.

## Where

- `features/tasks/hooks/useSync.ts` — in the transaction, when `changeset.isFullSync` is true:
  - Build the set of ids present in `changeset.changes` (excluding `isDeleted` ones).
  - For every current row id in `tasks` not in that set, delete it **and** cascade-delete its `tasks_extra` row (same rule as `03`).
  - Then apply upserts/deletes as normal.
  - Incremental syncs (`isFullSync === false`) must **not** do absence-based deletion.
- Account/API-key change → reset token. The key is written to expo-secure-store only through `setAuthToken()` in `features/authentication/util/getAuthToken.ts`, whose sole caller is `AuthTokenForm.tsx:25` (`await setAuthToken(value)`). Reset the token at that call site: after a successful `setAuthToken`, `store.setValue("syncToken", "")` so the next `sync()` sends `"*"`. `AuthTokenForm` renders under the TinyBase provider (Auth → TinyBase in the provider tree), so it can reach the store via the usual hook — confirm this when wiring.
  - Optional guard: only reset when the entered key actually differs from the stored one, to avoid forcing a full sync when the user re-saves the same key. Harmless either way; skip if it complicates the form.
  - `setAuthToken` itself stays store-agnostic (it's a pure secure-store util with its own tests) — don't pull TinyBase into it.

## Acceptance criteria

- On a full sync, a local task absent from the payload is deleted along with its `tasks_extra`; its session history is preserved.
- On a full sync of a genuinely empty account, `tasks` ends empty (correct — this is a *successful* response, not a caught failure).
- On an incremental sync, tasks absent from the (partial) payload are **kept**.
- Changing the API key causes the next sync to send `sync_token="*"`.
- Token-rejection recovery (the `"*"` retry from ticket `02`) flows through this reconcile path because it returns `isFullSync: true`.

## Notes

This is the only place "delete by absence" is allowed. It is what lets a token-rejection or account switch actually converge on remote deletions.

## Comments

- 2026-11-29 — Resolved in dbe9f21: full-sync reconcile-by-absence (gated on `isFullSync`) + `syncToken` reset on API-key change via `saveAuthTokenAndResetSync` (store-agnostic `setAuthToken` preserved).
