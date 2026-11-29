---
name: Mindful Cadence Light
colors:
  surface: '#faf8ff'
  surface-dim: '#d2d9f4'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f3ff'
  surface-container: '#eaedff'
  surface-container-high: '#e2e7ff'
  surface-container-highest: '#dae2fd'
  on-surface: '#131b2e'
  on-surface-variant: '#464555'
  inverse-surface: '#283044'
  inverse-on-surface: '#eef0ff'
  outline: '#777587'
  outline-variant: '#c7c4d8'
  surface-tint: '#4d44e3'
  primary: '#3525cd'
  on-primary: '#ffffff'
  primary-container: '#4f46e5'
  on-primary-container: '#dad7ff'
  inverse-primary: '#c3c0ff'
  secondary: '#006c4a'
  on-secondary: '#ffffff'
  secondary-container: '#82f5c1'
  on-secondary-container: '#00714e'
  tertiary: '#95002b'
  on-tertiary: '#ffffff'
  tertiary-container: '#bf0f3c'
  on-tertiary-container: '#ffd0d2'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e2dfff'
  primary-fixed-dim: '#c3c0ff'
  on-primary-fixed: '#0f0069'
  on-primary-fixed-variant: '#3323cc'
  secondary-fixed: '#85f8c4'
  secondary-fixed-dim: '#68dba9'
  on-secondary-fixed: '#002114'
  on-secondary-fixed-variant: '#005137'
  tertiary-fixed: '#ffdadb'
  tertiary-fixed-dim: '#ffb2b7'
  on-tertiary-fixed: '#40000d'
  on-tertiary-fixed-variant: '#92002a'
  background: '#faf8ff'
  on-background: '#131b2e'
  surface-variant: '#dae2fd'
typography:
  display-timer:
    fontFamily: JetBrains Mono
    fontSize: 4rem
    fontWeight: '500'
    lineHeight: 4.5rem
    letterSpacing: -0.05em
  display-timer-mobile:
    fontFamily: JetBrains Mono
    fontSize: 2.75rem
    fontWeight: '500'
    lineHeight: 3rem
    letterSpacing: -0.04em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 2rem
    fontWeight: '700'
    lineHeight: 2.5rem
    letterSpacing: -0.025em
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 1.5rem
    fontWeight: '700'
    lineHeight: 2rem
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 1.375rem
    fontWeight: '600'
    lineHeight: 1.75rem
    letterSpacing: -0.015em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 1.125rem
    fontWeight: '600'
    lineHeight: 1.5rem
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Inter
    fontSize: 1rem
    fontWeight: '400'
    lineHeight: 1.625rem
  body-md:
    fontFamily: Inter
    fontSize: 0.875rem
    fontWeight: '400'
    lineHeight: 1.375rem
  body-sm:
    fontFamily: Inter
    fontSize: 0.75rem
    fontWeight: '400'
    lineHeight: 1.125rem
  mono-metric:
    fontFamily: JetBrains Mono
    fontSize: 0.875rem
    fontWeight: '500'
    lineHeight: 1.25rem
    letterSpacing: -0.02em
  mono-delta:
    fontFamily: JetBrains Mono
    fontSize: 0.75rem
    fontWeight: '600'
    lineHeight: 1rem
    letterSpacing: 0em
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 0.8125rem
    fontWeight: '600'
    lineHeight: 1.125rem
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 0.6875rem
    fontWeight: '700'
    lineHeight: 0.875rem
    letterSpacing: 0.04em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-md: 1.5rem
  gutter-lg: 2rem
  margin: 1rem
  margin-md: 2rem
  margin-lg: 3rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

This design system establishes an atmosphere of luminous composure, non-judgmental accountability, and temporal equilibrium for a mindful productivity and task estimation platform. Rather than weaponizing urgency with punishing crimson alerts and anxiety-inducing countdown tickers, the interface treats time as a fluid, rhythmic medium.

The design movement synthesizes **Minimalism** with subtle **Tactile Precision**:
- **Clarity over Density:** Generous negative space offsets temporal complexity. Information is revealed in stages to sustain cognitive calm.
- **Supportive Feedback:** Deviations from planned durations are treated as calibration data, rendered with serene, temperate palettes rather than accusatory visual cues.
- **Architectural Poise:** Restrained slate tones, razor-sharp monospaced data tracks, and refined structural cards instill effortless focus and quiet confidence.

## Colors

The palette is anchored in crisp, luminous off-whites that evoke parchment and ambient daylight, paired with deep obsidian slate for high-clarity typography.

### Role Allocation
- **Primary (`#4f46e5` / `#6366f1`):** Represents focused engagement, active timers, and primary forward navigation. Use sparingly to maintain intentionality.
- **Secondary / Pacing Emerald (`#059669` / `#10b981`):** Represents equilibrium, tasks progressing within planned bounds, and mindful completion milestones.
- **Tertiary / Overrun Coral (`#f43f5e` / `#e11d48`):** Denotes tempo adjustments and tasks running past projected estimates. Kept soft and luminous to prevent sensory fatigue or stress.
- **Buffer Amber (`#d97706`):** Identifies planned buffers, temporal recalibrations, and transitional rest intervals.
- **Surface Architecture:** 
  - Canvas: `#f8fafc` transitioning to `#f1f5f9`
  - Base Containers / Card Surfaces: `#ffffff`
  - Recessed / Inactive Zones: `#edf2f7` to `#e2e8f0`
- **Text & Stroke Spectrum:**
  - High-emphasis headings and timer telemetry: `#0f172a`
  - Secondary metadata and supporting units: `#475569` and `#64748b`
  - Low-emphasis guidelines, dividers, and ghost strokes: `#e2e8f0` and `#cbd5e1`

## Typography

The typographic hierarchy harmonizes three distinct typefaces to separate contextual instruction, editorial structure, and quantitative feedback:

- **Plus Jakarta Sans:** Provides welcoming, modern headlines and structural navigation labels, softening data density with organic geometric forms.
- **Inter:** Ensures neutral, legibility-first reading comfort across multi-line task descriptions, reflections, and sub-labels.
- **JetBrains Mono:** Dedicated to temporal values, countdown metrics, estimated versus actual deltas, and progress percentages. Its fixed widths prevent layout jitter during active counter ticking.

Use tabular numerical alignment across all timer and delta components. Never track uppercase labels beyond `0.05em`.

## Layout & Spacing

The layout leverages a disciplined 8-point base scale wrapped in a fluid-responsive grid system designed for high visual breathing room:

- **Desktop (1024px+):** 12-column layout, max-width 1280px centered, 32px gutters (`gutter-lg`), and 48px canvas margin (`margin-lg`). Focus sessions can compress into an ultra-focused single-column viewport (max-width 640px).
- **Tablet (768px - 1023px):** 8-column layout, 24px gutters (`gutter-md`), 32px canvas margin (`margin-md`). Sidebar controls collapse into bottom action sheets or slide-over drawer rails.
- **Mobile (<768px):** 4-column layout, 16px gutters (`gutter`), 16px canvas margin (`margin`). Information cards stack vertically; peripheral estimation metrics move into secondary swipeable tabs.

Maintain deliberate air around active timer blocks using `space-xl` to prevent surrounding tasks from intruding on the immediate focus field.

## Elevation & Depth

Visual hierarchy relies on crisp surface layering combined with faint ambient illumination rather than dark drop shadows:

- **Base Canvas:** Pale lavender-tinted slate (`#f8fafc`).
- **Surface Elevation 1 (Resting Cards, Task Items):** Background `#ffffff` layered over canvas, bordered by a delicate translucent line (`border: 1px solid #e2e8f0`). Shadow: `0 1px 3px rgba(15, 23, 42, 0.04), 0 1px 2px rgba(15, 23, 42, 0.02)`.
- **Surface Elevation 2 (Active Running Task, Interactive Popovers):** Elevated surface `#ffffff` with a double-pass shadow: `0 4px 6px -1px rgba(15, 23, 42, 0.05), 0 2px 4px -2px rgba(15, 23, 42, 0.03)` with an outer ring of `0 0 0 1px rgba(79, 70, 229, 0.15)`.
- **Surface Elevation 3 (Modals, Recalibration Sheets):** Background `#ffffff` backed by a 24px blur overlay (`rgba(248, 250, 252, 0.75)`). Shadow: `0 20px 25px -5px rgba(15, 23, 42, 0.06), 0 8px 10px -6px rgba(15, 23, 42, 0.03)`.

## Shapes

The geometric personality features balanced, friendly curves that convey approachability without sacrificing structural rigor:

- **Standard Elements (Cards, Inputs, Banners):** Medium corner curvature (0.5rem / 8px).
- **Surface Enclosures & Dialogs:** Large curvature (1rem / 16px) for modal sheets and overarching session cards.
- **Interactive Badges, Metric Chips & Pills:** Full pill contour (9999px) for cadence status chips, elapsed time pills, and playback toggles.
- **Progress Track Indicators:** Subtle 9999px ends on linear pacing rails to maintain fluidity.

## Components

### Buttons
- **Primary Focus Button:** `#4f46e5` background with pure white text, 8px radius, padded with `0.625rem 1.25rem`. On hover, transitions to `#4338ca` with a subtle elevation shift. Focus outline: 2px offset ring in `#6366f1`.
- **Subtle / Ghost Control:** Transparent background with `#475569` text and `#e2e8f0` border. On hover, background shifts to `#f1f5f9` with text deepening to `#0f172a`.
- **Destructive / Reset:** Transparent background with `#f43f5e` text; hover state utilizes `#fff1f2`.

### Chips & Badges
- **Pacing Equilibrium Chip:** Light emerald surface (`#ecfdf5`), `#065f46` text, JetBrains Mono font. Used when tasks are completed within ±10% of estimation.
- **Overrun Notice Chip:** Soft warm coral surface (`#fff1f2`), `#9f1239` text, JetBrains Mono font. Displays overrun duration non-punitively (e.g., `+12m calibration`).
- **Buffer Chip:** Gentle amber tint (`#fffbeb`), `#92400e` text, communicating buffer intervals.

### Task Cards & Lists
- **Structure:** Crisp white background `#ffffff` with 1px border in `#e2e8f0` and 12px internal padding. 
- **Active Focus Variant:** Border color changes to `#6366f1` with a faint 2px left accent border. The current elapsed timer runs inside a dedicated mono counter nestled in the top-right header.
- **List Spacing:** 8px vertical gap (`space-sm`) between resting tasks to form an orderly, unscrambled timeline.

### Form Inputs & Estimation Selectors
- **Input Fields:** Crisp `#ffffff` container, 1px border in `#cbd5e1`, 8px radius. Active focus transitions border to `#4f46e5` with a `0 0 0 3px rgba(99, 102, 241, 0.15)` halo. Placeholder styled in `#94a3b8`.
- **Estimation Stepper:** Modular segments styled with JetBrains Mono numbers, paired with gentle increment and decrement controls.

### Checkboxes & Cadence Indicators
- **Task Completer:** Circular 20px toggle with 1.5px slate-300 stroke. Upon check, transitions to `#10b981` fill with an animated inward check glyph, providing reassuring haptic and visual finality.

### Chrono Ring & Progress Bars
- **Pacing Rail:** 6px track height with background `#e2e8f0` and rounded capsule terminals. The fill tracks active pacing in `#4f46e5`, smoothly interpolating toward `#059669` as target completion approaches, or shifting softly to `#f43f5e` if the user elects to continue into open-ended calibration.