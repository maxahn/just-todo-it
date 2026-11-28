# BUG: Missing function call parentheses on handleFetchAndSyncTasks

Status: ready-for-agent
Severity: high
Found: 2026-11-27 (architecture review)

## Location

`app/tabs/(tabs)/current-task/index.tsx:50`

## Description

The line reads `await handleFetchAndSyncTasks` instead of `await handleFetchAndSyncTasks()`. This awaits the function reference itself (which resolves immediately as a non-thenable), rather than calling the function. The pull-to-refresh sync silently does nothing.

## Reproduction

1. Open the current-task screen
2. Pull to refresh
3. Tasks do not actually sync from the Todoist API (the function is never called)

## Fix

Add the missing parentheses: `await handleFetchAndSyncTasks()`.

## Comments
