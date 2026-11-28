# BUG: Rules of Hooks violation in TaskTimer renderItem

Status: done
Severity: high
Found: 2026-11-27 (architecture review)

## Location

`features/tasks/components/TaskTimer.tsx:155`

## Description

`useRow(SUB_SESSION_TABLE_ID, item)` is called inside the `renderItem` callback of `Animated.FlatList`. React hooks cannot be called inside callbacks — they must be called at the top level of a component or inside other hooks. This violates the Rules of Hooks and can cause unpredictable behavior or crashes when the list re-renders with a different number of items.

## Reproduction

1. Start a session on a task
2. Pause and resume multiple times (creating several sub-sessions)
3. The FlatList renders each sub-session, calling `useRow` per item inside `renderItem`

## Fix

Extract the `renderItem` body into a dedicated `SubSessionRow` component that calls `useRow` at its own top level.

## Comments
