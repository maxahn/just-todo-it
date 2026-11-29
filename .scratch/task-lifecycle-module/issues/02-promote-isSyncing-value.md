Status: ready-for-agent
Blocked by: none

# Promote `isSyncing` to a TinyBase value

Spec §"Shared transient flags". Removing the provider means `isSyncing` can no
longer be provider `useState`; it must be shared across every screen that
triggers/observes a sync. Add it to the store value schema.

## Scope
- `store/index.ts`: add `isSyncing: { type: "boolean", default: false }` to
  `setValuesSchema`.

## Notes
- The Sync hook (05) reads/writes it via `useValue("isSyncing")` /
  `store.setValue`. No other change here.
- Do NOT add `isCompleting` to the store — it stays local to the Session hook
  (spec: triggered+read in the same place).

## Done when
- Schema has `isSyncing`; typecheck no worse than baseline.
