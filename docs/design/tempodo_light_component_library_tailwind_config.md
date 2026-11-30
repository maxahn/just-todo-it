# TempoDo — Light Mode Component Library & Tailwind CSS Reference

Design System: **Mindful Cadence Light** (`{{DATA:DESIGN_SYSTEM:DESIGN_SYSTEM_2}}`)  
Typography: **Plus Jakarta Sans** (Headings / UI), **Inter** (Body), **JetBrains Mono** (Timer & Metrics)  
Target: Tailwind CSS v3.x+ / Mobile-first Responsive UI

---

## 1. `tailwind.config.js`

Add this configuration to your project to integrate the exact color tokens, typographic scales, borders, and shadows utilized throughout the TempoDo Light mode design.

```javascript
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    "./src/**/*.{html,js,ts,jsx,tsx,vue,svelte}",
  ],
  theme: {
    extend: {
      colors: {
        // Core Palette & Accents
        primary: {
          DEFAULT: '#4F46E5', // Focus Indigo / Primary Brand
          hover: '#4338CA',
          light: '#EEF2FF',
          dark: '#3730A3',
        },
        pacing: {
          DEFAULT: '#059669', // Pacing Emerald (On-target / Spot on)
          surface: '#ECFDF5',
          border: '#A7F3D0',
          text: '#065F46',
        },
        overrun: {
          DEFAULT: '#E11D48', // Overrun Soft Rose / Coral (Exceeded estimate)
          surface: '#FFF1F2',
          border: '#FECDD3',
          text: '#9F1239',
        },
        buffer: {
          DEFAULT: '#D97706', // Buffer Amber (Approaching limit / Adjustment needed)
          surface: '#FFFBEB',
          border: '#FDE68A',
          text: '#92400E',
        },
        neutral: {
          DEFAULT: '#6366F1', // Secondary Indigo / Informational
          surface: '#F5F3FF',
          border: '#DDD6FE',
          text: '#4C1D95',
        },
        // Surface & Background System (Light Elevation Layers)
        surface: {
          DEFAULT: '#FAF8FF',         // Main app canvas background
          dim: '#D2D9F4',             // Inactive background / divider tone
          bright: '#FFFFFF',          // Elevated pure white card layer
          lowest: '#FFFFFF',          // Card base level 0
          low: '#F2F3FF',             // Secondary container / inner chip wells
          mid: '#EBEFFF',             // Mid-tier container layer
          high: '#E2E8F0',            // Borders & subtle card dividers
        },
        // Text & Contrast
        text: {
          primary: '#0F172A',         // Slate Obsidian (High contrast headings & values)
          secondary: '#475569',       // Slate Secondary (Subtitles, metadata, units)
          muted: '#94A3B8',           // Muted cues, placeholders, timestamps
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.25rem',
        '4xl': '1.75rem',
      },
      boxShadow: {
        'soft-sm': '0 1px 2px 0 rgba(79, 70, 229, 0.04)',
        'soft-md': '0 4px 14px 0 rgba(15, 23, 42, 0.05), 0 1px 3px 0 rgba(15, 23, 42, 0.02)',
        'soft-lg': '0 10px 25px -3px rgba(79, 70, 229, 0.08), 0 4px 6px -2px rgba(15, 23, 42, 0.03)',
        'elevated': '0 12px 30px -4px rgba(79, 70, 229, 0.12)',
        'inner-glow': 'inset 0 1px 0 rgba(255, 255, 255, 0.9)',
      },
    },
  },
  plugins: [],
}
```

---

## 2. Global Styles & Typography Setup

Add the Google Fonts import to your global CSS (`index.css` or `globals.css`):

```css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap');

@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  background-color: #FAF8FF;
  color: #0F172A;
  font-family: 'Plus Jakarta Sans', sans-serif;
  -webkit-font-smoothing: antialiased;
}
```

---

## 3. Atomic Components & Tailwind Patterns

### A. Temporal Status Badges & Drift Chips

#### 1. "Spot On" (Calibrated / Within ±5%)
```html
<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
  <svg class="w-3.5 h-3.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
    <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
  </svg>
  Spot on
</span>
```

#### 2. "Overtime Alert" / "Needs Buffer" (Exceeded Estimate)
```html
<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
  <svg class="w-3.5 h-3.5 text-rose-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
    <path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
  +29% overtime trend
</span>
```

#### 3. "Buffer Suggested"
```html
<span class="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-mono font-medium bg-rose-100/70 text-rose-800">
  Buffer suggested: +13m
</span>
```

#### 4. Baseline Session (First-time Estimation)
```html
<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
  <svg class="w-3.5 h-3.5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
    <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
  </svg>
  Baseline Session
</span>
```

---

### B. Daily Temporal Flow Metric Card

Visualizes total budget time vs. actual elapsed focus time with a dual-color progress track.

```html
<div class="bg-white rounded-3xl p-5 border border-slate-100 shadow-soft-md">
  <!-- Card Header -->
  <div class="flex items-center justify-between mb-4">
    <div class="flex items-center gap-2">
      <div class="w-7 h-7 rounded-full bg-indigo-50 flex items-center justify-center text-primary">
        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <h3 class="text-base font-bold text-slate-900">Daily Temporal Flow</h3>
    </div>
    <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
      ⏳ 1h 35m left
    </span>
  </div>

  <!-- Metric Split -->
  <div class="grid grid-cols-2 gap-3 mb-4">
    <div class="bg-[#F8F9FE] rounded-2xl p-3 border border-slate-100">
      <div class="flex items-center justify-between text-xs text-slate-500 font-medium mb-1">
        <span>Budget Plan</span>
        <svg class="w-3.5 h-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3" />
        </svg>
      </div>
      <div class="text-xl font-bold font-mono text-slate-900">4h 15m</div>
      <div class="text-[11px] text-slate-500 mt-0.5">5 tasks planned</div>
    </div>

    <div class="bg-[#F8F9FE] rounded-2xl p-3 border border-slate-100">
      <div class="flex items-center justify-between text-xs text-slate-500 font-medium mb-1">
        <span>Actual Spent</span>
        <svg class="w-3.5 h-3.5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
        </svg>
      </div>
      <div class="text-xl font-bold font-mono text-emerald-600">2h 40m</div>
      <div class="text-[11px] text-slate-500 mt-0.5">2 completed</div>
    </div>
  </div>

  <!-- Progress Bar & Target Window -->
  <div class="space-y-1.5">
    <div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
      <div class="h-full bg-gradient-to-r from-emerald-400 to-indigo-600 rounded-full" style="width: 62%"></div>
    </div>
    <div class="flex items-center justify-between text-[11px] font-mono">
      <span class="text-emerald-700 font-semibold">62% actualized</span>
      <span class="text-slate-500">Target Window: 4h 15m</span>
    </div>
  </div>
</div>
```

---

### C. Duration Allowance Steppers (Quick Select)

```html
<div class="flex items-center gap-2">
  <!-- Inactive 15m -->
  <button type="button" class="flex-1 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200/80 text-slate-700 transition">
    15m
  </button>
  <!-- Active 25m -->
  <button type="button" class="flex-1 py-2 rounded-xl text-xs font-semibold bg-primary text-white shadow-soft-sm shadow-primary/30 transition">
    25m
  </button>
  <!-- Inactive 45m -->
  <button type="button" class="flex-1 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200/80 text-slate-700 transition">
    45m
  </button>
  <!-- Inactive 60m -->
  <button type="button" class="flex-1 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200/80 text-slate-700 transition">
    60m
  </button>
</div>
```

---

### D. Task Item Card (With Rolling Drift Visualizer)

```html
<div class="bg-white rounded-3xl p-4 border border-slate-100 shadow-soft-md space-y-3">
  <!-- Task Title & Category -->
  <div class="flex items-start justify-between gap-3">
    <div class="flex items-start gap-2.5">
      <button class="mt-0.5 w-5 h-5 rounded-full border-2 border-slate-300 hover:border-primary flex items-center justify-center transition"></button>
      <div>
        <h4 class="text-sm font-bold text-slate-900 leading-snug">Draft Q3 Product Strategy Doc</h4>
        <div class="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
          <span class="font-medium text-slate-700">Estimated: 45 min</span>
          <span>•</span>
          <span class="text-indigo-600 font-medium">Deep Focus</span>
        </div>
      </div>
    </div>
  </div>

  <!-- Calibration Banner -->
  <div class="bg-rose-50/70 rounded-2xl p-3 border border-rose-100/80 space-y-2">
    <div class="flex items-center justify-between">
      <span class="text-xs font-bold text-rose-700 flex items-center gap-1.5">
        <svg class="w-3.5 h-3.5 text-rose-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3" />
        </svg>
        +29% overtime trend
      </span>
      <span class="text-[11px] font-mono font-medium text-rose-800 bg-rose-100 px-2 py-0.5 rounded">
        Buffer suggested: +13m
      </span>
    </div>
    
    <!-- Visual Progress Gauge with Overrun Gap -->
    <div class="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden flex">
      <div class="h-full bg-indigo-600" style="width: 75%"></div>
      <div class="h-full bg-rose-500" style="width: 25%"></div>
    </div>

    <div class="flex items-center justify-between text-[11px] text-slate-600 font-medium">
      <span>Avg of last 5 runs: <strong class="font-mono text-slate-900">58 min</strong></span>
      <span class="text-rose-600 font-semibold">Needs buffer</span>
    </div>
  </div>

  <!-- Footer Actions -->
  <div class="flex items-center justify-between pt-1">
    <span class="text-xs text-slate-500 font-medium">⚑ Est finish: 9:52 AM</span>
    <button class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-primary hover:bg-primary-hover text-white shadow-soft-sm transition">
      <svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M8 5v14l11-7z" />
      </svg>
      Start Timer
    </button>
  </div>
</div>
```

---

### E. Active Focus Timer Dial (Dual State)

#### 1. Overtime Running State (`-298:37`)
```html
<div class="relative w-64 h-64 mx-auto flex items-center justify-center">
  <!-- SVG Dual Arc (Emerald baseline + Coral Overrun) -->
  <svg class="w-full h-full -rotate-90" viewBox="0 0 100 100">
    <circle cx="50" cy="50" r="42" stroke="#E2E8F0" stroke-width="6" fill="transparent" />
    <!-- 30m Baseline in Emerald -->
    <circle cx="50" cy="50" r="42" stroke="#059669" stroke-width="6" fill="transparent" stroke-dasharray="264" stroke-dashoffset="66" stroke-linecap="round" />
    <!-- Overrun in Coral -->
    <circle cx="50" cy="50" r="42" stroke="#E11D48" stroke-width="6" fill="transparent" stroke-dasharray="264" stroke-dashoffset="198" stroke-linecap="round" />
  </svg>

  <!-- Center Digital Readout -->
  <div class="absolute inset-0 flex flex-col items-center justify-center text-center">
    <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-rose-100 text-rose-700 mb-1">
      ⚠️ Overtime Running
    </span>
    <div class="text-4xl font-bold font-mono tracking-tight text-rose-600">
      -298:37
    </div>
    <div class="text-xs text-slate-500 font-medium mt-1">
      ⏳ Initial 30:00 elapsed
    </div>
  </div>
</div>
```

---

### F. Multi-Session Task History Ledger

```html
<div class="bg-white rounded-3xl p-5 border border-slate-100 shadow-soft-md space-y-3">
  <div class="flex items-center justify-between">
    <div>
      <h3 class="text-base font-bold text-slate-900">Focus Sessions</h3>
      <p class="text-xs text-slate-500">Pausing logs a completed session chunk towards this task.</p>
    </div>
    <div class="text-right">
      <span class="text-xs font-mono font-bold text-slate-900">Total: 57m 37s</span>
      <div class="text-[10px] text-slate-400">3 sessions</div>
    </div>
  </div>

  <div class="space-y-2 pt-1">
    <!-- Active Session 3 -->
    <div class="flex items-center justify-between p-3 rounded-2xl bg-rose-50/60 border border-rose-100">
      <div class="flex items-center gap-2.5">
        <span class="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse"></span>
        <div>
          <div class="flex items-center gap-2">
            <span class="text-xs font-bold text-slate-900">Session 3</span>
            <span class="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-rose-200/70 text-rose-800">In Progress</span>
          </div>
          <span class="text-[11px] text-slate-500 font-mono">10:05 AM – Now (Active)</span>
        </div>
      </div>
      <span class="font-mono text-xs font-bold text-rose-600">14m 25s</span>
    </div>

    <!-- Paused Session 2 -->
    <div class="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100">
      <div class="flex items-center gap-2.5">
        <span class="w-2 h-2 rounded-full bg-slate-300"></span>
        <div>
          <div class="flex items-center gap-2">
            <span class="text-xs font-semibold text-slate-800">Session 2</span>
            <span class="text-[10px] font-medium text-slate-500">Paused</span>
          </div>
          <span class="text-[11px] text-slate-400 font-mono">09:35 AM – 09:53 AM</span>
        </div>
      </div>
      <span class="font-mono text-xs font-medium text-slate-700">18m 12s</span>
    </div>

    <!-- Paused Session 1 -->
    <div class="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100">
      <div class="flex items-center gap-2.5">
        <span class="w-2 h-2 rounded-full bg-slate-300"></span>
        <div>
          <div class="flex items-center gap-2">
            <span class="text-xs font-semibold text-slate-800">Session 1</span>
            <span class="text-[10px] font-medium text-slate-500">Paused</span>
          </div>
          <span class="text-[11px] text-slate-400 font-mono">09:00 AM – 09:25 AM</span>
        </div>
      </div>
      <span class="font-mono text-xs font-medium text-slate-700">25m 00s</span>
    </div>
  </div>

  <div class="flex items-center justify-between pt-1 text-[11px] font-mono">
    <span class="text-slate-500">3 sessions logged</span>
    <span class="text-rose-600 font-semibold bg-rose-50 px-2 py-0.5 rounded">+27m 37s vs 30m est</span>
  </div>
</div>
```

---

### G. Reflection & Auto-Calibration Card

```html
<div class="bg-indigo-50/60 rounded-3xl p-5 border border-indigo-100 space-y-3">
  <div class="flex items-start gap-3">
    <div class="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
      <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    </div>
    <div>
      <span class="text-[10px] font-bold tracking-wider uppercase text-indigo-700">Internalization Takeaway</span>
      <h4 class="text-sm font-bold text-slate-900 mt-0.5">Your afternoon writing tasks consistently take <span class="text-rose-600">35% longer</span> than planned.</h4>
    </div>
  </div>

  <div class="bg-white/80 rounded-2xl p-3 border border-indigo-100 text-xs text-slate-600 flex items-center gap-2">
    <span>✨</span>
    <span>Add a <strong>+15m buffer</strong> to deep writing and creative review blocks.</span>
  </div>

  <div class="flex items-center gap-2 pt-1">
    <button class="flex-1 py-2.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-white shadow-soft-sm transition">
      Auto-Apply Tomorrow
    </button>
    <button class="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-white/60 transition">
      Dismiss
    </button>
  </div>
</div>
```

---

## 4. Design Guidelines for Future Screens
1. **Light Mode Elevation Rule**: Background `#FAF8FF` stays flat; elevated cards use pure `#FFFFFF` with `shadow-soft-md` and `border-slate-100`.
2. **Numeric Rigor**: Any time-based delta (`+29%`, `-298:37`, `4h 15m`) must render in `font-mono` (`JetBrains Mono`) for tabular alignment.
3. **Constructive Tone**: Overtime colors are never harsh aggressive red, but gentle rose (`#E11D48`) and soft alert chips (`#FFF1F2`) to maintain a mindful, guilt-free calibration practice.
