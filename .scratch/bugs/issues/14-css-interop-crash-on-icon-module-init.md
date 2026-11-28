# BUG: react-native-css-interop crash during icon module initialization

Status: needs-triage
Severity: critical
Found: 2026-11-27 (dev server error)

## Location

- Crash site: `node_modules/react-native-css-interop/dist/runtime/wrap-jsx.js:20`
- Trigger: `components/ui/icon/index.tsx:1216` (module-level `createIcon()` JSX)

## Description

The app crashes on startup when `react-native-css-interop`'s JSX wrapper intercepts a `createIcon()` call in the Gluestack UI icon component. The crash happens during module initialization — before any component renders.

**Import chain:** `app/authenticate.tsx` → `features/authentication/components/AuthTokenForm.tsx` → `components/ui/input/index.tsx` (line 13 imports `EyeIcon` from `../icon`) → `components/ui/icon/index.tsx` → crash in `wrap-jsx.js`.

**Version mismatch:** `react-native-css-interop@0.1.22` and `nativewind@4.1.23` predate `react-native@0.88.1` (Expo 58). These packages have newer releases that likely include RN 0.88 compatibility.

| Package | Installed | Latest Stable |
|---|---|---|
| `react-native` | 0.88.1 | — |
| `react-native-css-interop` | 0.1.22 | 0.2.7 |
| `nativewind` | 4.1.23 | 4.2.7 |

## Dev Server Output

```
ERROR
Code: wrap-jsx.js
  18 |             type = api_1.interopComponents.get(type) ?? type;
  19 |         }
> 20 |         return jsx.call(jsx, type, props, ...rest);
     |                        ^

Call Stack
  <anonymous> (node_modules/react-native-css-interop/dist/runtime/wrap-jsx.js:20:24)
  <global> (components/ui/icon/index.tsx:1216:5)
  <global> (components/ui/input/index.tsx:13)
  <global> (features/authentication/components/AuthTokenForm.tsx:2)
  <global> (app/authenticate.tsx:2)
```

## Fix

Upgrade `nativewind` to `^4.2.7` and `react-native-css-interop` to `^0.2.7`. The 0.2.x line of css-interop has significant changes — test thoroughly after upgrade. Alternatively, evaluate NativeWind 5.x (`5.0.0-rc.1` available) which may be the intended path for Expo 58 / RN 0.88.

Marked `needs-triage` because the fix is a dependency upgrade with potential breaking changes requiring manual testing and validation across all screens.

## Comments
