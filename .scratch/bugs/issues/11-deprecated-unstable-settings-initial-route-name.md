# BUG: unstable_settings.initialRouteName deprecated in Expo Router

Status: ready-for-agent
Severity: low
Found: 2026-11-27 (dev server warning)

## Location

`app/tabs/_layout.tsx:6-9`

## Description

The `unstable_settings` export uses `initialRouteName: "(tabs)"`, which Expo Router has deprecated in favor of the `anchor` property.

```ts
export const unstable_settings = {
  initialRouteName: "(tabs)",  // deprecated
};
```

## Dev Server Output

```
WARN  `unstable_settings.initialRouteName` is deprecated. Use `unstable_settings.anchor` instead.
```

## Fix

Change `initialRouteName` to `anchor`:

```ts
export const unstable_settings = {
  anchor: "(tabs)",
};
```

Note: a commented-out `unstable_settings` in `app/_layout.tsx:27-30` also uses `initialRouteName` but is inactive — can be cleaned up at the same time.

## Comments
