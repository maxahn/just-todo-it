import React, { useState } from "react";

/**
 * TempoDo Component Library & Design Tokens Preview Screen (.tsx)
 *
 * Features:
 * - Dynamic Dark/Light Theme Switcher with instant class & token adaptation
 * - Atomic Tokens & Tonal Elevation Matrix (Base, Card Containers, Inset Wells)
 * - Typography Specimen & Temporal Delta Badges (Spot-on, Overrun, Buffer, Baseline)
 * - Interactive Duration Steppers & Action Controls
 * - Circular Temporal Visualizers & Rolling Variance Chart
 * - Multi-session Task Cards & Cognitive Takeaway Banners
 *
 * Requires: Tailwind CSS v3.x, Lucide React (or SVG equivalents embedded below)
 * Fonts: Plus Jakarta Sans, Inter, JetBrains Mono
 */

export interface TokenItem {
  name: string;
  role: string;
  lightHex: string;
  darkHex: string;
  iconBgLight: string;
  iconBgDark: string;
}

export const TempoDoComponentLibrary: React.FC = () => {
  const [isDark, setIsDark] = useState<boolean>(true);
  const [selectedDuration, setSelectedDuration] = useState<number>(25);
  const [taskInput, setTaskInput] = useState<string>(
    "Draft Q3 Product Strategy",
  );

  const toggleTheme = () => setIsDark((prev) => !prev);

  // Palette tokens spec
  const tokens: TokenItem[] = [
    {
      name: "Focus Indigo",
      role: "Primary rhythm & brand",
      lightHex: "#4F46E5",
      darkHex: "#818CF8",
      iconBgLight: "bg-indigo-50 text-indigo-600",
      iconBgDark: "bg-indigo-950/80 text-indigo-400",
    },
    {
      name: "Pacing Emerald",
      role: "Equilibrium / Spot on",
      lightHex: "#059669",
      darkHex: "#45DFA4",
      iconBgLight: "bg-emerald-50 text-emerald-600",
      iconBgDark: "bg-emerald-950/80 text-emerald-400",
    },
    {
      name: "Overrun Coral",
      role: "Mindful delta notice",
      lightHex: "#E11D48",
      darkHex: "#FFB4AB",
      iconBgLight: "bg-rose-50 text-rose-600",
      iconBgDark: "bg-rose-950/80 text-rose-400",
    },
    {
      name: "Buffer Amber",
      role: "Boundary calibration",
      lightHex: "#D97706",
      darkHex: "#FFB95F",
      iconBgLight: "bg-amber-50 text-amber-600",
      iconBgDark: "bg-amber-950/80 text-amber-400",
    },
  ];

  return (
    <div
      className={`min-h-screen font-sans transition-colors duration-300 pb-28 ${
        isDark ? "bg-[#0B1326] text-slate-100" : "bg-[#FAF8FF] text-slate-900"
      }`}
    >
      {/* Top Application Bar */}
      <header
        className={`sticky top-0 z-30 px-5 py-3.5 backdrop-blur-md border-b transition-colors ${
          isDark
            ? "bg-[#0B1326]/85 border-slate-800/80"
            : "bg-[#FAF8FF]/85 border-slate-200/80"
        }`}
      >
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-600 to-indigo-400 flex items-center justify-center text-white font-bold text-sm shadow-md">
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.5"
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-base tracking-tight">
                  TempoDo
                </span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded font-semibold ${
                    isDark
                      ? "bg-indigo-950/70 text-indigo-300 border border-indigo-800/50"
                      : "bg-indigo-100 text-indigo-700"
                  }`}
                >
                  v2.4
                </span>
              </div>
              <p
                className={`text-[11px] leading-tight ${isDark ? "text-slate-400" : "text-slate-500"}`}
              >
                Component System
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Quick Sun/Moon Nav Toggle */}
            <button
              onClick={toggleTheme}
              aria-label="Toggle Theme Mode"
              className={`p-2 rounded-xl border transition ${
                isDark
                  ? "bg-[#131B2E] border-slate-800 text-amber-300 hover:bg-slate-800"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm"
              }`}
            >
              {isDark ? (
                <svg
                  className="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
                  />
                </svg>
              ) : (
                <svg
                  className="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
                  />
                </svg>
              )}
            </button>
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                isDark
                  ? "bg-indigo-600 text-white"
                  : "bg-indigo-600 text-white shadow-sm"
              }`}
            >
              TD
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-md mx-auto px-4 pt-4 space-y-6">
        {/* Hero Banner with Theme Segment Control */}
        <section
          className={`p-5 rounded-3xl border transition shadow-sm ${
            isDark
              ? "bg-gradient-to-b from-[#131B2E] to-[#0E1626] border-slate-800"
              : "bg-white border-slate-200/80 shadow-indigo-100/50"
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                isDark
                  ? "bg-indigo-950/70 text-indigo-400 border border-indigo-800/60"
                  : "bg-indigo-50 text-indigo-700 border border-indigo-200"
              }`}
            >
              ✦ {isDark ? "v1.2 Mindful Deep" : "v1.2 Mindful Light"}
            </span>
            <span
              className={`text-[11px] font-mono font-medium ${
                isDark ? "text-emerald-400" : "text-emerald-700"
              }`}
            >
              ● {isDark ? "Dark Active" : "Light Active"}
            </span>
          </div>

          <h1 className="text-xl font-extrabold tracking-tight">
            Component Library & Tokens
          </h1>
          <p
            className={`text-xs mt-1 leading-relaxed ${
              isDark ? "text-slate-400" : "text-slate-600"
            }`}
          >
            Atomic UI elements, temporal visualizers, and state variants for
            TempoDo in luminous composure light and deep obsidian dark modes.
          </p>

          {/* Interactive Light / Dark Toggle Pills */}
          <div
            className={`mt-4 p-1 rounded-2xl flex items-center transition border ${
              isDark
                ? "bg-[#0B1326] border-slate-800"
                : "bg-[#F2F3FF] border-slate-200"
            }`}
          >
            <button
              onClick={() => setIsDark(false)}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold transition ${
                !isDark
                  ? "bg-white text-indigo-700 shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <span>☀️</span> Light Luminous
            </button>
            <button
              onClick={() => setIsDark(true)}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold transition ${
                isDark
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span>🌙</span> Dark Deep
            </button>
          </div>
        </section>

        {/* 01: Tokens & Tonal Elevation */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <span
              className={`px-2 py-0.5 rounded font-mono text-xs font-bold ${
                isDark
                  ? "bg-indigo-950 text-indigo-400"
                  : "bg-indigo-100 text-indigo-700"
              }`}
            >
              01
            </span>
            <h2 className="text-sm font-bold uppercase tracking-wider">
              Tokens & Tonal Elevation
            </h2>
          </div>

          {/* Color Tokens Grid */}
          <div className="grid grid-cols-2 gap-2.5">
            {tokens.map((token) => (
              <div
                key={token.name}
                className={`p-3.5 rounded-2xl border transition ${
                  isDark
                    ? "bg-[#131B2E] border-slate-800/80"
                    : "bg-white border-slate-200/80 shadow-sm"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div
                    className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-bold ${
                      isDark ? token.iconBgDark : token.iconBgLight
                    }`}
                  >
                    ●
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-400">
                    {isDark ? token.darkHex : token.lightHex}
                  </span>
                </div>
                <div className="text-xs font-bold leading-tight">
                  {token.name}
                </div>
                <div
                  className={`text-[10px] mt-0.5 ${isDark ? "text-slate-400" : "text-slate-500"}`}
                >
                  {token.role}
                </div>
              </div>
            ))}
          </div>

          {/* Theme Comparison Matrix */}
          <div
            className={`p-4 rounded-3xl border transition ${
              isDark
                ? "bg-[#131B2E] border-slate-800"
                : "bg-white border-slate-200 shadow-sm"
            }`}
          >
            <div className="flex items-center justify-between text-xs font-bold mb-3">
              <span className="flex items-center gap-1.5">
                <span>⇆</span> THEME COMPARISON MATRIX
              </span>
              <span
                className={`text-[10px] font-mono ${isDark ? "text-slate-400" : "text-slate-500"}`}
              >
                Side-by-Side Spec
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              {/* Light Spec Card */}
              <div className="bg-[#FAF8FF] border border-slate-200 rounded-2xl p-3 text-slate-800">
                <div className="flex items-center justify-between font-bold text-[11px] mb-2">
                  <span className="flex items-center gap-1 text-slate-900">
                    ☀️ Light
                  </span>
                  <span className="font-mono text-[10px] bg-slate-200/70 px-1.5 py-0.5 rounded text-slate-700">
                    #FAF8FF
                  </span>
                </div>
                <div className="bg-white p-2 rounded-xl border border-slate-100 shadow-xs mb-2">
                  <div className="text-[10px] text-slate-500">
                    Surface 1 Card
                  </div>
                  <div className="font-mono text-xs font-bold text-indigo-600 flex justify-between items-center">
                    24:59
                    <span className="text-[9px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded-full">
                      Spot on
                    </span>
                  </div>
                </div>
                <div className="text-[10px] font-mono text-slate-500 flex justify-between">
                  <span>Overrun:</span>
                  <span className="font-bold text-rose-600">#E11D48</span>
                </div>
              </div>

              {/* Dark Spec Card */}
              <div className="bg-[#0B1326] border border-slate-800 rounded-2xl p-3 text-slate-100">
                <div className="flex items-center justify-between font-bold text-[11px] mb-2">
                  <span className="flex items-center gap-1 text-slate-200">
                    🌙 Dark
                  </span>
                  <span className="font-mono text-[10px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-300">
                    #0B1326
                  </span>
                </div>
                <div className="bg-[#131B2E] p-2 rounded-xl border border-slate-800/80 mb-2">
                  <div className="text-[10px] text-slate-400">
                    Surface 1 Card
                  </div>
                  <div className="font-mono text-xs font-bold text-indigo-400 flex justify-between items-center">
                    24:59
                    <span className="text-[9px] bg-emerald-950/80 text-emerald-400 px-1.5 py-0.5 rounded-full">
                      Spot on
                    </span>
                  </div>
                </div>
                <div className="text-[10px] font-mono text-slate-400 flex justify-between">
                  <span>Overrun:</span>
                  <span className="font-bold text-[#FFB4AB]">#FFB4AB</span>
                </div>
              </div>
            </div>
          </div>

          {/* Elevation Layers */}
          <div
            className={`p-3.5 rounded-2xl border space-y-2 text-xs ${
              isDark
                ? "bg-[#131B2E] border-slate-800"
                : "bg-white border-slate-200 shadow-sm"
            }`}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Surface Elevation Layers
            </div>
            <div className="flex items-center justify-between p-2 rounded-xl bg-slate-500/5">
              <span className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-400"></span>
                <span>Base Canvas ({isDark ? "#0B1326" : "#FAF8FF"})</span>
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                Elevation 0
              </span>
            </div>
            <div className="flex items-center justify-between p-2 rounded-xl bg-slate-500/10 font-medium">
              <span className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
                <span>Resting Card ({isDark ? "#131B2E" : "#FFFFFF"})</span>
              </span>
              <span className="font-mono text-[10px] text-indigo-400">
                Elevation 1
              </span>
            </div>
            <div className="flex items-center justify-between p-2 rounded-xl bg-slate-500/15">
              <span className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                <span>Inner Inset Well ({isDark ? "#171F33" : "#F2F3FF"})</span>
              </span>
              <span className="font-mono text-[10px] text-slate-400">
                Subcontainer
              </span>
            </div>
          </div>
        </section>

        {/* 02: Typography & Delta Badges */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <span
              className={`px-2 py-0.5 rounded font-mono text-xs font-bold ${
                isDark
                  ? "bg-indigo-950 text-indigo-400"
                  : "bg-indigo-100 text-indigo-700"
              }`}
            >
              02
            </span>
            <h2 className="text-sm font-bold uppercase tracking-wider">
              Typography & Delta Badges
            </h2>
          </div>

          <div
            className={`p-4 rounded-3xl border space-y-3 ${
              isDark
                ? "bg-[#131B2E] border-slate-800"
                : "bg-white border-slate-200 shadow-sm"
            }`}
          >
            <div>
              <div className="flex items-center justify-between text-[10px] font-mono text-indigo-400 font-bold mb-1">
                <span>DISPLAY & HEADLINE</span>
                <span>Plus Jakarta Sans Bold</span>
              </div>
              <div className="text-xl font-extrabold tracking-tight">
                Mindful Precision 25m
              </div>
            </div>

            <div className="border-t border-slate-700/30 pt-2.5">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-1">
                <span>NARRATIVE & BODY</span>
                <span>Inter Regular / Medium</span>
              </div>
              <p
                className={`text-xs leading-relaxed ${isDark ? "text-slate-300" : "text-slate-600"}`}
              >
                Time is treated as an elastic, supportive rhythm rather than a
                punitive boundary.
              </p>
            </div>

            <div className="border-t border-slate-700/30 pt-2.5">
              <div className="flex items-center justify-between text-[10px] font-mono text-indigo-400 mb-1">
                <span>TABULAR METRICS</span>
                <span>JetBrains Mono</span>
              </div>
              <div className="font-mono text-2xl font-bold tracking-tight text-indigo-500 flex items-center justify-between">
                00:24:59
                <span
                  className={`text-[10px] font-sans font-semibold px-2 py-0.5 rounded-full ${
                    isDark
                      ? "bg-slate-800 text-slate-300"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  RESTING
                </span>
              </div>
            </div>

            {/* Badges Collection */}
            <div className="border-t border-slate-700/30 pt-3 space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Calibration Status Chips
              </div>
              <div className="flex flex-wrap gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                    isDark
                      ? "bg-emerald-950/70 text-emerald-400 border border-emerald-800/60"
                      : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  }`}
                >
                  ✓ Spot on (±5%)
                </span>

                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                    isDark
                      ? "bg-rose-950/70 text-rose-300 border border-rose-800/60"
                      : "bg-rose-50 text-rose-700 border border-rose-200"
                  }`}
                >
                  ⏱ Overtime Active (-07:45)
                </span>

                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                    isDark
                      ? "bg-rose-900/40 text-rose-300 border border-rose-800/40"
                      : "bg-rose-100/70 text-rose-800"
                  }`}
                >
                  📈 +29% overtime trend
                </span>

                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                    isDark
                      ? "bg-indigo-950/70 text-indigo-300 border border-indigo-800/60"
                      : "bg-indigo-50 text-indigo-700 border border-indigo-200"
                  }`}
                >
                  ⊕ Buffer suggested: +13m
                </span>

                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                    isDark
                      ? "bg-slate-800 text-slate-300"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  🛡 Baseline Session
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 03: Interactive Controls & Steppers */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <span
              className={`px-2 py-0.5 rounded font-mono text-xs font-bold ${
                isDark
                  ? "bg-indigo-950 text-indigo-400"
                  : "bg-indigo-100 text-indigo-700"
              }`}
            >
              03
            </span>
            <h2 className="text-sm font-bold uppercase tracking-wider">
              Interactive Controls & Steppers
            </h2>
          </div>

          <div
            className={`p-4 rounded-3xl border space-y-4 ${
              isDark
                ? "bg-[#131B2E] border-slate-800"
                : "bg-white border-slate-200 shadow-sm"
            }`}
          >
            {/* Duration Allowance */}
            <div>
              <label className="text-xs font-bold block mb-2 text-slate-400">
                Duration Allowance (Tap to Select)
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[15, 25, 45, 60].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setSelectedDuration(mins)}
                    className={`py-2 rounded-xl text-xs font-bold transition font-mono ${
                      selectedDuration === mins
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                        : isDark
                          ? "bg-[#171F33] text-slate-300 hover:bg-slate-800"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>

            {/* Input with Adaptive Estimation Pill */}
            <div>
              <label className="text-xs font-bold block mb-1 text-slate-400">
                Task with Adaptive Estimation
              </label>
              <div
                className={`flex items-center gap-2 p-2.5 rounded-2xl border transition ${
                  isDark
                    ? "bg-[#0B1326] border-slate-800"
                    : "bg-slate-50 border-slate-200"
                }`}
              >
                <input
                  type="text"
                  value={taskInput}
                  onChange={(e) => setTaskInput(e.target.value)}
                  className="bg-transparent text-xs font-semibold flex-1 outline-hidden"
                  placeholder="Task name..."
                />
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold whitespace-nowrap ${
                    isDark
                      ? "bg-indigo-950 text-indigo-300"
                      : "bg-indigo-100 text-indigo-700"
                  }`}
                >
                  ⚡ ~35m est
                </span>
              </div>
            </div>

            {/* Buttons Hierarchy */}
            <div className="space-y-2 pt-1">
              <button className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md shadow-indigo-600/30 flex items-center justify-center gap-2 transition">
                <svg
                  className="w-4 h-4"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M8 5v14l11-7z" />
                </svg>
                Start Focus Timer
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  className={`py-2 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition ${
                    isDark
                      ? "border-slate-800 bg-[#171F33] text-slate-300 hover:bg-slate-800"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span>+</span> +5m Adjust
                </button>
                <button
                  className={`py-2 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition ${
                    isDark
                      ? "border-slate-800 bg-[#171F33] text-slate-300 hover:bg-slate-800"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span>⏸</span> Pause Timer
                </button>
              </div>

              <div className="text-center">
                <button className="text-[11px] font-semibold text-indigo-400 hover:underline">
                  ⚙ Auto-adjust default estimate for this category
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 04: Temporal Visualizers & Dials */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <span
              className={`px-2 py-0.5 rounded font-mono text-xs font-bold ${
                isDark
                  ? "bg-indigo-950 text-indigo-400"
                  : "bg-indigo-100 text-indigo-700"
              }`}
            >
              04
            </span>
            <h2 className="text-sm font-bold uppercase tracking-wider">
              Temporal Visualizers & Dials
            </h2>
          </div>

          <div
            className={`p-4 rounded-3xl border space-y-4 ${
              isDark
                ? "bg-[#131B2E] border-slate-800"
                : "bg-white border-slate-200 shadow-sm"
            }`}
          >
            {/* Side-by-side Dials */}
            <div className="grid grid-cols-2 gap-3">
              {/* Dial 1: Flow Cadence */}
              <div
                className={`p-3 rounded-2xl border text-center ${
                  isDark
                    ? "bg-[#0B1326] border-slate-800"
                    : "bg-[#FAF8FF] border-slate-200"
                }`}
              >
                <span className="text-[10px] font-bold tracking-wider uppercase text-slate-400 block mb-2">
                  FLOW CADENCE
                </span>
                <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
                  <svg
                    className="w-full h-full -rotate-90"
                    viewBox="0 0 100 100"
                  >
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke={isDark ? "#1F293D" : "#E2E8F0"}
                      strokeWidth="6"
                      fill="transparent"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="#059669"
                      strokeWidth="6"
                      fill="transparent"
                      strokeDasharray="251"
                      strokeDashoffset="75"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-mono text-sm font-bold">17:42</span>
                    <span className="text-[9px] text-slate-400">of 25m</span>
                  </div>
                </div>
                <div className="text-[10px] font-semibold text-emerald-500 mt-2">
                  ● Calm Equilibrium
                </div>
              </div>

              {/* Dial 2: Overrun Notice */}
              <div
                className={`p-3 rounded-2xl border text-center ${
                  isDark
                    ? "bg-[#0B1326] border-slate-800"
                    : "bg-[#FAF8FF] border-slate-200"
                }`}
              >
                <span className="text-[10px] font-bold tracking-wider uppercase text-slate-400 block mb-2">
                  OVERRUN NOTICE
                </span>
                <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
                  <svg
                    className="w-full h-full -rotate-90"
                    viewBox="0 0 100 100"
                  >
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke={isDark ? "#1F293D" : "#E2E8F0"}
                      strokeWidth="6"
                      fill="transparent"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      stroke="#E11D48"
                      strokeWidth="6"
                      fill="transparent"
                      strokeDasharray="251"
                      strokeDashoffset="120"
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-mono text-sm font-bold text-rose-500">
                      -07:45
                    </span>
                    <span className="text-[9px] text-rose-400">overtime</span>
                  </div>
                </div>
                <div className="text-[10px] font-semibold text-rose-400 mt-2">
                  ● Mindful Delta
                </div>
              </div>
            </div>

            {/* Rolling Variance Bar Chart */}
            <div
              className={`p-3.5 rounded-2xl border ${
                isDark
                  ? "bg-[#0B1326] border-slate-800"
                  : "bg-slate-50 border-slate-200"
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div>
                  <div className="text-xs font-bold">Rolling Variance</div>
                  <div className="text-[10px] text-slate-400">
                    Last 5 Focus Sessions vs Estimate
                  </div>
                </div>
                <span className="font-mono text-xs font-bold text-indigo-400 bg-indigo-950/60 px-2 py-0.5 rounded">
                  avg +2.6m
                </span>
              </div>

              {/* Bars */}
              <div className="grid grid-cols-5 gap-2 items-end h-24 pt-4 border-b border-dashed border-slate-700/50 pb-2">
                {[
                  {
                    id: "S1",
                    val: "-2m",
                    height: "40%",
                    color: "bg-emerald-500",
                  },
                  {
                    id: "S2",
                    val: "+12m",
                    height: "85%",
                    color: "bg-rose-500",
                  },
                  {
                    id: "S3",
                    val: "0m",
                    height: "50%",
                    color: "bg-emerald-500",
                  },
                  {
                    id: "S4",
                    val: "-5m",
                    height: "35%",
                    color: "bg-emerald-500",
                  },
                  {
                    id: "S5",
                    val: "+8m",
                    height: "70%",
                    color: "bg-emerald-400",
                  },
                ].map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col items-center h-full justify-end"
                  >
                    <span className="font-mono text-[9px] font-bold text-slate-400 mb-1">
                      {item.val}
                    </span>
                    <div
                      className={`w-full rounded-t-md transition-all ${item.color}`}
                      style={{ height: item.height }}
                    ></div>
                    <span className="text-[9px] font-mono text-slate-500 mt-1">
                      {item.id}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 05: Task Card States */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <span
              className={`px-2 py-0.5 rounded font-mono text-xs font-bold ${
                isDark
                  ? "bg-indigo-950 text-indigo-400"
                  : "bg-indigo-100 text-indigo-700"
              }`}
            >
              05
            </span>
            <h2 className="text-sm font-bold uppercase tracking-wider">
              Task Card States
            </h2>
          </div>

          <div className="space-y-3">
            {/* Overrun Task Card */}
            <div
              className={`p-4 rounded-3xl border space-y-3 ${
                isDark
                  ? "bg-[#131B2E] border-slate-800"
                  : "bg-white border-slate-200 shadow-sm"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 mt-1.5 shrink-0"></span>
                  <div>
                    <h3 className="text-xs font-bold">
                      Architect GraphQL Schema
                    </h3>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                      Planned 30m • Spent 37m 45s
                    </div>
                  </div>
                </div>
                <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400">
                  +07:45
                </span>
              </div>

              {/* Progress Bar with Overrun Split */}
              <div className="space-y-1">
                <div className="w-full h-2 rounded-full bg-slate-700/40 overflow-hidden flex">
                  <div
                    className="bg-indigo-500 h-full"
                    style={{ width: "80%" }}
                  ></div>
                  <div
                    className="bg-rose-500 h-full"
                    style={{ width: "20%" }}
                  ></div>
                </div>
                <div className="flex justify-between text-[10px] font-mono text-slate-400">
                  <span>00:00</span>
                  <span>Target 30:00</span>
                  <span className="text-rose-400 font-bold">+7:45 Delta</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[10px] text-slate-400 flex items-center gap-1">
                  <span>⚠</span> Mindful Overrun • Extended flow
                </span>
                <button className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-500 transition">
                  Complete
                </button>
              </div>
            </div>

            {/* Calibrated Spot-On Task Card */}
            <div
              className={`p-3.5 rounded-2xl border flex items-center justify-between ${
                isDark
                  ? "bg-[#131B2E] border-slate-800"
                  : "bg-white border-slate-200 shadow-sm"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs font-bold">
                  ✓
                </div>
                <div>
                  <div className="text-xs font-bold">Weekly Team Cadence</div>
                  <div className="text-[10px] text-slate-400 font-mono">
                    Exact estimate: 20m
                  </div>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400">
                  Spot on
                </span>
                <div className="text-[9px] font-mono text-emerald-400 mt-0.5">
                  Δ 00:12
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 06: Insight & Reflection Callouts */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <span
              className={`px-2 py-0.5 rounded font-mono text-xs font-bold ${
                isDark
                  ? "bg-indigo-950 text-indigo-400"
                  : "bg-indigo-100 text-indigo-700"
              }`}
            >
              06
            </span>
            <h2 className="text-sm font-bold uppercase tracking-wider">
              Insight & Reflection Callouts
            </h2>
          </div>

          <div
            className={`p-4 rounded-3xl border space-y-3 ${
              isDark
                ? "bg-[#131B2E] border-slate-800"
                : "bg-indigo-50/70 border-indigo-100 shadow-sm"
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
              </div>
              <div>
                <span className="text-[10px] font-bold tracking-wider uppercase text-indigo-400">
                  Internalization Takeaway: Afternoon Estimation Drift
                </span>
                <h4 className="text-xs font-bold mt-0.5 leading-snug">
                  Your afternoon focus sessions consistently trend{" "}
                  <span className="text-rose-400">+18%</span> over estimate.
                  Would you like TempoDo to gracefully add an automatic 5-minute
                  buffer?
                </h4>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
                  isDark
                    ? "text-slate-400 hover:text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Dismiss
              </button>
              <button className="flex-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition shadow-md shadow-indigo-600/30">
                Auto-apply Tomorrow
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Bottom Sticky Tab Navigation Bar */}
      <nav
        className={`fixed bottom-0 left-0 right-0 z-30 border-t backdrop-blur-md transition-colors ${
          isDark
            ? "bg-[#0B1326]/90 border-slate-800 text-slate-400"
            : "bg-white/90 border-slate-200 text-slate-500 shadow-lg"
        }`}
      >
        <div className="max-w-md mx-auto flex items-center justify-around py-2.5 px-4 text-center">
          <button className="flex flex-col items-center gap-1 text-[10px] font-medium hover:text-indigo-400 transition">
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <span>Today</span>
          </button>

          <button className="flex flex-col items-center gap-1 text-[10px] font-medium hover:text-indigo-400 transition">
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span>Focus</span>
          </button>

          <button className="flex flex-col items-center gap-1 text-[10px] font-medium hover:text-indigo-400 transition">
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
            <span>Insights</span>
          </button>

          <button
            className={`flex flex-col items-center gap-1 text-[10px] font-bold transition px-3 py-1 rounded-xl ${
              isDark
                ? "text-indigo-400 bg-indigo-950/60"
                : "text-indigo-600 bg-indigo-50"
            }`}
          >
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
              />
            </svg>
            <span>Tokens</span>
          </button>
        </div>
      </nav>
    </div>
  );
};

export default TempoDoComponentLibrary;
