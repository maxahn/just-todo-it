# BUG: Ghost "index" tab screen declared with no matching route file

Status: resolved
Severity: medium
Found: 2026-11-27 (dev server warning)

## Location

`app/tabs/(tabs)/_layout.tsx:39-45`

## Description

The Tabs layout declares `<Tabs.Screen name="index" />`, but no `index.tsx` file exists under `app/tabs/(tabs)/`. The actual files in that directory are: `player.tsx`, `tasks.tsx`, `current-task/`, and `summary/`.

This ghost screen declaration causes Expo Router to warn that the declared route doesn't match any file on disk.

```tsx
<Tabs.Screen
  name="index"
  options={{
    title: "Current Task",
    tabBarIcon: ({ color }) => (
      <TabBarIcon name="bullseye" color={color} />
    ),
  }}
/>
```

## Dev Server Output

```
WARN  [Layout children]: No route named "index" exists in nested children:
["player", "tasks", "current-task", "summary/index"]
```

## Fix

Remove the `<Tabs.Screen name="index">` block (lines 39-45) from `app/tabs/(tabs)/_layout.tsx`. It appears to be a duplicate of the `current-task` tab (same title and icon).

## Answer

Removed the `<Tabs.Screen name="index">` block (lines 38-46) from `app/tabs/(tabs)/_layout.tsx`. It was a duplicate of the `current-task` tab with the same title and icon, and no `index.tsx` route file existed.

**Commit:** `5376024` on branch `fix/13-ghost-index-tab-screen`

## Comments
