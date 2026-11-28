# BUG: Extraneous "authenticate" route declared in tabs Stack layout

Status: ready-for-agent
Severity: medium
Found: 2026-11-27 (dev server warning)

## Location

`app/tabs/_layout.tsx:17`

## Description

The tabs Stack layout declares `<Stack.Screen name="authenticate" />`, but no `authenticate.tsx` file exists under `app/tabs/`. The actual authenticate route lives at `app/authenticate.tsx` (root level), and is handled by the root `<Slot />` in `app/_layout.tsx`.

This is a leftover from an earlier routing architecture where `authenticate` may have lived under `tabs/`.

```tsx
<Stack>
  <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
  <Stack.Screen name="authenticate" options={{ headerShown: false }} />  {/* no matching file */}
</Stack>
```

## Dev Server Output

```
WARN  [Layout children]: Too many screens defined. Route "authenticate" is extraneous.
```

## Fix

Remove the `<Stack.Screen name="authenticate" ... />` line from `app/tabs/_layout.tsx`. The authenticate screen is routed via the root layout.

## Comments
