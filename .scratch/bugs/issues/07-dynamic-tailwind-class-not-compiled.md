# BUG: Dynamic Tailwind class names not statically analyzable

Status: ready-for-agent
Severity: low
Found: 2026-11-27 (architecture review)

## Location

`features/tasks/components/TaskCard.tsx:29`

## Description

The border color is set via string interpolation: `border-${getPriorityColor(task.priority)}`. Tailwind CSS (and NativeWind) uses static analysis to determine which utility classes to include in the build. Dynamically constructed class names are invisible to this analysis, so the generated `border-red-500`, `border-orange-500`, etc. classes may be missing from the compiled stylesheet, resulting in no visible border color.

## Reproduction

1. View the task list with tasks of different priorities
2. Border colors may not appear if Tailwind tree-shaking dropped the dynamic classes

## Fix

Use a lookup map that returns complete class names:

```typescript
const PRIORITY_BORDER: Record<number, string> = {
  1: 'border-slate-400',
  2: 'border-blue-500',
  3: 'border-orange-500',
  4: 'border-red-500',
};
```

Or add the classes to the `safelist` in `tailwind.config.js`.

## Comments
