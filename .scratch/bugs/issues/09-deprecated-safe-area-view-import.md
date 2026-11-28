# BUG: SafeAreaView imported from deprecated react-native source

Status: ready-for-agent
Severity: medium
Found: 2026-11-27 (dev server warning)

## Location

- `components/ui/wrapper/ScreenWrapper.tsx:2` (primary — used on 5 screens)
- `components/ui/safe-area-view/index.tsx:2` (barrel re-export)

## Description

`SafeAreaView` is imported from `"react-native"`, which has been deprecated. The replacement package `react-native-safe-area-context` is already installed as a dependency (`~5.11.1`).

The `ScreenWrapper` component wraps every screen in the app (`authenticate`, `player`, `timer`, `current-task/index`, `summary/index`), so this warning fires on every screen render.

## Dev Server Output

```
WARN  SafeAreaView has been deprecated and will be removed in a future release.
Please use 'react-native-safe-area-context' instead.
```

## Fix

Replace `import { SafeAreaView } from "react-native"` with `import { SafeAreaView } from "react-native-safe-area-context"` in both files. The context version accepts an `edges` prop for controlling which edges to pad — verify `ScreenWrapper` usage doesn't need adjustment.

## Comments
