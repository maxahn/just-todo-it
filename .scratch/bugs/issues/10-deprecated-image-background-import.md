# BUG: ImageBackground imported from deprecated react-native source

Status: ready-for-agent
Severity: low
Found: 2026-11-27 (dev server warning)

## Location

`components/ui/image-background/index.tsx:2`

## Description

`ImageBackground` is imported from `"react-native"`, which has been deprecated. No active consumers import this component — it may be loaded via barrel re-exports at module initialization time, which still triggers the warning.

## Dev Server Output

```
WARN  ImageBackground is deprecated and will be removed in a future release.
Use a View with an absolutely positioned Image instead.
```

## Fix

Replace the `ImageBackground` wrapper with a `View` containing an absolutely positioned `Image`, per the React Native deprecation guidance. Low priority since no consumers currently use this component — alternatively, delete the file if it's confirmed unused.

## Comments
