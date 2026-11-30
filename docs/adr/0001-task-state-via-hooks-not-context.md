# Task state lives in hooks over TinyBase, not a React context/provider

**Context.** Task lifecycle state and actions were concentrated in a single `TasksContext`/`TasksProvider` with a 17-member interface. Because the context value is a fresh object each render, every consumer re-rendered on any change, and the provider added a level to the tree that CLAUDE.md documented as central.

**Decision.** We removed `TasksProvider`/`TasksContext` entirely. State is read directly from TinyBase via its granular `useValue`/`useRow` subscriptions, and actions are grouped into three plain domain hooks — `useActiveTask`, `useSession`, `useSync` — that operate on the store. Shared transient state that outlives a single component (e.g. `isSyncing`) is promoted to a TinyBase value; state read only where it is triggered (e.g. `isCompleting`) stays local to its hook.

**Why.** TinyBase already provides per-value subscriptions, so a context was redundant machinery that actively hurt by broadcasting re-renders. Hooks-over-store delivers the re-render scoping the context could not, shrinks the surface each consumer depends on, and makes each module testable in isolation.

**Consequence.** There is no `TasksProvider` in the tree despite older docs referencing one — this is deliberate. New shared task state should be added as a TinyBase value, not a new context.
