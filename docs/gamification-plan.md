# Gamification Module — Implementation Plan

Status: ready-for-agent

## Context

Add an optional, toggleable gamification layer to the app. Users link tasks to one or more **Skills**;
completing a task awards **EXP** (split across its linked skills), skills **level up**, and skills left
unworked **degrade** — losing EXP and eventually leveling down. A **Profile** screen shows every skill
and its progression. A single flag switches the whole feature off, hiding the tab, the task inputs, and
the award logic while preserving data.

EXP is driven by focused **time invested** (already computed from sub-sessions), scaled by optional
per-task sliders — difficulty, anxiety, importance, novelty — each defaulting to 1× and draggable up.
On top of the core loop: **streaks + a decay shield**, an **overall level + titles**,
**achievements/badges**, and **daily quests**.

### Decisions made with the user

- **Task→skill linking:** in-app assignment (a local mapping), not Todoist labels or projects.
- **Skills:** a preset starter set plus user-created custom skills.
- **EXP:** focused minutes × an **additive** multiplier `1 + Σ(sliderᵢ − 1) × weight` (sliders 1–5).
- **Extras:** all four — streaks + decay shield, overall level + titles, achievements, daily quests.
- **Test seam:** a single store-level behavioral seam (see Verification).

### Architectural facts the plan rests on

- State is a TinyBase `MergeableStore` persisted to SQLite (`store/index.ts`,
  `store/hooks/useAndStartPersister.ts`). New tables added to `setTablesSchema` persist automatically —
  no migration code. Because the store is mergeable (multi-device/CRDT), mutable scalar counters lose
  updates, so **EXP is modelled as an append-only event log summed on read**, and **degradation is
  computed at read time**, never stored.
- There is **no tag/label/category concept** today — Todoist `labels` are dropped in
  `store/util/formatTask.ts` — so skill↔task links live in our own table.
- Task completion funnels through **`complete()` in `features/tasks/hooks/useSession.ts`**, which stamps
  `sessions.completedAt`. We tap that via a **TinyBase cell listener** so the tasks feature stays
  untouched and toggling is clean.
- `tasks_extra` already declares unused `anxietyLevel` and `difficulty` cells — reused for two of the
  sliders; we add two more.
- Features live under `features/<name>/` as `types.ts` + `hooks/` + `utils/` (pure, unit-tested) +
  `components/` + barrel `index.ts`; hooks read TinyBase directly (ADR 0001, no context). Tabs are
  registered in `app/tabs/(tabs)/_layout.tsx`.
- Reusable UI: `components/tempo/MetricCard.tsx` (header + stat wells + inline progress bar) is the
  template for skill cards; plus `components/ui/progress`, `ui/slider`, `ui/switch`, `ui/badge`,
  `ui/avatar`, `ui/card`, and `ScreenWrapper`/`ScrollViewScreenWrapper`.

## Data model (new, in `store/index.ts`)

Add a `gamificationEnabled` value and new tables; extend `tasks_extra`.

| Table / value | Shape | Notes |
| --- | --- | --- |
| `gamificationEnabled` (value) | `boolean`, default `false` | Master toggle. |
| `tasks_extra` (+) | `difficulty`, `anxietyLevel`, `importance`, `novelty` — all `number`, default `1` | Sliders 1–5. `difficulty`/`anxietyLevel` already exist (add defaults); `importance`/`novelty` are new. |
| `skills` | `id, name, icon, color, order, createdAt, isArchived` | Preset + custom skill definitions. |
| `task_skills` | `taskId, skillId` — row id `${taskId}:${skillId}` | Idempotent task↔skill link. |
| `exp_events` | `id, skillId, taskId, sessionId, amount, awardedAt, kind` | **Append-only** source of truth. |
| `achievements` | `id` (= code), `unlockedAt` | Set once per code; idempotent. |

- **Why append-only `exp_events`:** a skill's raw EXP = `Σ amount`. Writes never read-modify-write, so
  they merge safely across devices. `kind` distinguishes `"task"` vs `"quest"` bonus awards.
- **Idempotency / recurring tasks:** a task award row id is `${sessionId}:${skillId}`. Re-processing the
  same session (backfill, multi-device replay) overwrites the same row → never double-counts. Each
  recurring-task occurrence is a **new session id**, so each occurrence awards fresh EXP.
- **Degradation is not stored** — effective EXP is derived on read from
  `(rawExp, lastAwardedAt, streak)`.

## EXP, level & decay math

Pure utils in `features/gamification/utils/`, each with colocated `__tests__/`. All constants
(slider weight, level curve, decay rate, grace, shield, titles, presets, achievements, quests) live in
**`features/gamification/config.ts`** so balancing is one file.

- **Completion minutes:** reuse `features/tasks/utils/sumSessionsDurationMs.ts` over the session's
  sub-sessions → minutes.
- **`computeTaskExp(minutes, sliders)`** → `round(minutes × multiplier)`, where
  `multiplier = 1 + Σ(sliderᵢ − 1) × WEIGHT` (additive; sliders clamped 1–5).
- **`splitExp(baseExp, nSkills)`** → `floor(baseExp / nSkills)` per linked skill.
- **`expToLevel(totalExp)`** → `{ level, expIntoLevel, expForNext, pct }` via a monotonic curve
  (e.g. cumulative `C·level^1.5`).
- **`computeStreak(eventDates, now, tz)`** → consecutive days with ≥1 event.
- **`computeDecay(rawExp, lastAwardedAt, now, streak)`** →
  `max(0, rawExp − DECAY_PER_DAY × max(0, idleDays − GRACE_DAYS) × shield(streak))`. Returns **effective
  EXP**, fed to `expToLevel` so decay can cross a level boundary and **level a skill down**. Floor at 0.
  `DECAY_PER_DAY = 0` disables degradation entirely.
- **`computeSkillProgress(skillId, events, now)`** ties it together → raw → decay → level/pct + streak.
- **`computeOverall(allProgress)`** → aggregate effective EXP → overall level + **title** (threshold
  table, e.g. Novice → Adept → Master).
- **`detectAchievements(state)`** → newly-satisfied achievement codes (badge defs in config).
- **`dailyQuests(date)`** → deterministic quest set seeded by date; **`questProgress(quests, events)`**
  derives completion from that day's events. Completing a quest emits a `kind:"quest"` `exp_event` with
  id `quest:${date}:${questId}` (idempotent bonus).

## Hooks (`features/gamification/hooks/`)

- `useGamificationEnabled()` — read/write the `gamificationEnabled` value (mirrors `useActiveTask`).
- `useSkills()` — list/create/rename/recolor/archive skills; seeds the preset starter set on first
  enable when the table is empty.
- `useTaskSkills(taskId)` — read linked skills, toggle a link (`setRow`/`delRow` on `task_skills`).
- `useTaskSliders(taskId)` — read/write difficulty/anxiety/importance/novelty via the existing
  `updateTaskExtra` path (`features/tasks/hooks/useActiveTask.ts`).
- `useSkillProgress()` — subscribe to `exp_events` + `skills`, return computed progress per skill +
  overall (via the pure utils).
- `useAwardOnCompletion()` — **the tap**: when enabled, registers
  `store.addCellListener("sessions", null, "completedAt", …)`; on empty→set it reads the session's task,
  its linked skills, computes & splits EXP, writes idempotent `exp_events`, then runs achievement +
  quest detection. No-ops when disabled. Mounted once near the app root.

## UI

- **Profile tab** `app/tabs/(tabs)/profile/index.tsx` (+ `_layout.tsx` mirroring `settings/`): overall
  level header + title + streak flames, a **SkillCard** per skill (MetricCard-style: level, EXP into
  level, progress bar, decay/streak badge), an achievements grid, and today's quests.
- **Tab gating:** in `app/tabs/(tabs)/_layout.tsx` read `useValue("gamificationEnabled")` and render the
  `<Tabs.Screen name="profile" …>` only when true (FontAwesome icon e.g. `"trophy"`).
- **Settings toggle:** a `<Switch>` row in `app/tabs/(tabs)/settings/index.tsx` bound to
  `useGamificationEnabled()` (Switch pattern already used in `current-task/index.tsx`).
- **Task assignment + sliders:** a `SkillPickerAndSliders` component shown (only when enabled) on the
  current-task / task detail screen — multi-select skill chips + four `ui/slider`s (default 1).

## New / changed files

- **New:** `features/gamification/` (`types.ts`, `config.ts`, `index.ts`, `utils/*` + `__tests__/`,
  `hooks/*`, `components/*`); `app/tabs/(tabs)/profile/index.tsx` (+ `_layout.tsx`).
- **Changed:** `store/index.ts` (value + tables + `tasks_extra` defaults/new cells);
  `app/tabs/(tabs)/_layout.tsx` (gated tab); `app/tabs/(tabs)/settings/index.tsx` (toggle); the task
  detail screen (assignment/sliders); app-root mount of `useAwardOnCompletion`.

## TDD implementation order (vertical slices)

Build red→green, one slice at a time, each a failing test at the **single store seam** then the minimal
code to pass it. Earlier slices force the schema + award wiring into existence; later slices grow the
pure utils. No horizontal "all tests first". UI slices (picker/sliders, Profile screen, tab gating,
settings toggle) are verified by the manual run, not the store seam.

1. **Award, one skill, time-only** — seed a skill, a `task_skills` link, a session whose sub-sessions
   total N minutes; set `completedAt` → assert one `exp_events` row, `amount = round(N)`. Forces the
   `skills`/`task_skills`/`exp_events` schema, the completion listener, `sumSessionsDurationMs` reuse,
   and `computeTaskExp` (multiplier = 1). Tracer bullet — proves the whole wiring end-to-end.
2. **Slider multiplier** — difficulty = 3 → `amount = round(N × (1 + 2·WEIGHT))`. Grows `computeTaskExp`.
3. **Split across skills** — link 2 skills → two rows, each `floor(base/2)`. Adds `splitExp`.
4. **Idempotent re-award** — re-set `completedAt` on the same session → still one row per skill. Forces
   the `${sessionId}:${skillId}` id.
5. **Recurring occurrence** — a new session id for the same task → fresh award rows.
6. **Skill progress read model** — seed `exp_events` → assert computed `{level, pct}`. Adds `expToLevel`.
7. **Decay / level-down** — injected `now` + old `awardedAt` → assert reduced level; `DECAY_PER_DAY=0` →
   no decay. Adds `computeDecay`.
8. **Streak + shield** — consecutive-day events → assert streak length and slowed decay. Adds
   `computeStreak` + shield.
9. **Overall level + title** — aggregate across skills. Adds `computeOverall`.
10. **Achievements** — threshold met → idempotent `achievements` row. Adds `detectAchievements`.
11. **Daily quest** — day's events satisfy a quest → idempotent `kind:"quest"` bonus `exp_event`.
12. **Toggle off** — `gamificationEnabled=false` → listener no-ops, no rows written.

## Docs & tracker (follow repo conventions)

- **Spec:** `.scratch/gamification/spec.md` (Status line, Problem Statement, Solution, User Stories,
  Implementation Decisions, Testing Decisions).
- **Issues:** `.scratch/gamification/issues/NN-*.md` numbered from `01`, each `Status: ready-for-agent`
  (+ `Blocked by:`), with `## What / Where / Acceptance criteria / Notes` pointing at a test template.
  Slicing follows the 12 slices above.
- **ADR:** `docs/adr/0004-gamification-as-toggleable-module.md` — record: append-only `exp_events` summed
  on read, read-time decay, idempotent `${sessionId}:${skillId}` awards, listener tap over coupling the
  tasks feature. Cross-reference ADR 0001.
- **GLOSSARY.md additions:** Skill, EXP, EXP Event, Skill Level, Degradation (pick one canonical term via
  `_Avoid_: decay`), Decay Shield, Streak, Overall Level, Daily Quest — reused verbatim in issue titles
  and test names.

## Verification

**Primary seam (confirmed): a single store-level behavioral seam.** All logic is verified by driving a
real in-memory store (`createTestStore()` / `test-utils/testStore.tsx`, prior art `useSync.test.tsx`):
seed `skills` + `task_skills` links + sliders + a session, set `sessions.completedAt`, let the award
engine react, and assert on **observable store state** — `exp_events` rows and the derived progress
(level / decay / streak / overall). The pure utils stay pure but their contract is asserted at this one
seam. Decay/streak utils take an **injected `now`** so time-dependent behavior is deterministic under the
`TZ=UTC` setup.

1. **Store-seam tests** — `npm run test:ci`. Through the seam above: EXP = minutes × additive multiplier;
   split across N skills; level-up; decay crossing a level boundary (level-down) and `DECAY_PER_DAY=0`
   disabling it; streak counting + shield; idempotent re-award (re-set `completedAt` → no double count);
   new session id (recurring occurrence) → fresh EXP; quest bonus idempotency. Old `awardedAt` timestamps
   are seeded to exercise decay.
2. **Manual run** (`/run`): enable in Settings → Profile tab appears → assign skills + sliders to a task
   → start a timed session → complete → EXP appears on Profile; disable → tab, sliders and awards all
   gone, data intact.
