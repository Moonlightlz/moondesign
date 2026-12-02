# 00 · Sources, comparison and deduplication

How MoonDesign was built: what was taken from each of the 17 repositories, what was merged because it
really was the same thing, what was kept separate even though it looked similar, and how each
contradiction was resolved. Deduplication criterion: **only merge what says the same thing with the same
scope**. Two similar rules with different scopes (desktop vs. touch, app vs. landing, Safari vs.
Chrome) are both kept, and the doc says when each one applies.

## 1. What was taken from each repository

| # | Repo | License | What it brings to MoonDesign | Where it lives |
|---|------|---------|------------------------------|----------------|
| 1 | UI UX Pro Max (nextlevelbuilder) | MIT | Full search engine (80 styles, 194 palettes/products, 74 font pairings, 1934 Google Fonts, 141 UX rules, 105 icons, 20 GSAP presets, 25 charts, 23 stacks); 3-layer token architecture; component specs; states and state priority; pre-delivery checklist | `engine/` (copied as is), refs 02, 06, 10 |
| 2 | Taste Skill (Leonxlnx) | MIT | "One system" (one primary button, one radius family, one type scale); 12-column grid with `.wrap` = `min(100% - 2*gutter, 1280px)`; 4→128 spacing scale; text sizes by role; 13px minimum; measure ≤62ch; motion tokens (150/120/90 ms) and distances (lift 2px, zoom 1.02–1.03, press .985); copy tells (AI phrases); performance budget; verification widths 1440/1024/820/768/390/320 | refs 02, 03, 04, 08, 09, 14 |
| 3 | Impeccable (pbakaus) | Apache-2.0 | Surface modes (Persuade/Operate/Read/Experience); the 62 detector rules; "craft floor" (absolute bans); optical alignment with `text-box-trim` + `size-adjust`; timing table; /20 audit score with P0–P3; adaptation by input (`pointer`/`hover`); "refining preserves, redesigning replaces"; operate = fixed rem scale | refs 01, 03, 08, 09, 10 |
| 4 | Emil Kowalski Skills | MIT | Animation decision framework (frequency → animate at all?); durations per element; custom curves; `scale(.97)` on `:active`; never `scale(0)`; popovers originating from the trigger; Apple springs (damping/response); interruptibility; gestures (velocity, pointer capture, rubber-banding); UI/perf cheatsheets; worst-case data (break-ui); library choice | refs 06, 07, 08, 13, 14 |
| 5 | Penpot | MPL-2.0 | Tokens in W3C DTCG format with aliases and math, sets and themes (light/dark); `rem` spacing scale via `px2rem`; semantic z-index (panels/dropdown/modal) | refs 02, 13 |
| 6 | shadcn/ui | MIT | OKLCH tokens in CSS variables; base radius `--radius: .625rem` with `calc()` derivatives; dense desktop sizes (36px button, 36px input); iOS `text-base md:text-sm` pattern on inputs; 3px focus ring; `data-slot`; `antialiased` on body | refs 02, 06, 13 |
| 7 | Tailwind CSS v4 | MIT | Preflight (cross-browser reset: `text-size-adjust`, `font: inherit` on controls, `appearance: button` for iOS, Safari date-input fixes); `--spacing: .25rem` scale; type sizes with paired line-heights; 40/48/64/80/96rem breakpoints; `hover` variant that only applies under `@media (hover: hover)`; `pointer-coarse/fine` variants | refs 01, 02, 13, `assets/moon-base.css` |
| 8 | Radix UI Primitives | MIT | Overlay accessibility patterns: FocusScope, DismissableLayer (Esc/click outside), Portal, scroll lock with scrollbar compensation, `hideOthers`, Presence (exit animation), roving focus, submenu safe triangle, tooltip 700ms/skip 300ms | refs 06, 07, 13 |
| 9 | Lucide | ISC | Icon specification: 24×24 canvas, 2px stroke, round joins/caps, 1px padding, 2px/1px radii, `aria-hidden` by default, `nonScalingStroke` | ref 12 |
| 10 | Motion (motiondivision) | MIT | Springs/layout/gesture implementation; vanilla `animate()` API; `MotionConfig reducedMotion="user"`; hardware acceleration since 14.2 | refs 08, 13 |
| 11 | Magic UI | MIT | Effects catalog (blur-fade, number-ticker, marquee, border-beam, shimmer, dock, bento, Safari/iPhone mockups…) classified by mode: most are "slop" in operational apps | refs 09, 13 |
| 12 | Floating UI | MIT | flip/shift/offset/size/hide, `autoUpdate`, `fixed` strategy against clipping, **rounding by devicePixelRatio** to avoid blurry text on 1.25x/2x screens | refs 01, 06, 13 |
| 13 | Sonner | MIT | Toast defaults: 4 s, 3 visible, 356px wide, 14px gap, 24px offset (16px on mobile <600px), 45px swipe, pauses when the tab is hidden, `aria-live="polite"` | refs 06, 13 |
| 14 | dnd kit | MIT | Activation constraints: touch = 250ms delay/5px tolerance, mouse = 5px distance; keyboard sensor; screen-reader announcements; `touch-action` | refs 07, 13 |
| 15 | Recharts | MIT | `accessibilityLayer` (on by default in v3), responsive container | refs 11, 13 |
| 16 | Storybook | MIT | Viewports (INITIAL_VIEWPORTS), Measure & Outline to debug alignment, accessibility, interaction and visual tests | refs 13, 14 |
| 17 | Playwright | Apache-2.0 | Chromium/WebKit/Firefox engines, device descriptors (iPhone 15 = 393×659 @3x, iPad Pro 11 = 834×1194 @2x, Desktop Safari @2x), emulation (DPR, touch, color scheme, reduced motion), per-platform snapshots because "fonts and rendering differ" | ref 14, `scripts/moon-devices.mjs` |

## 2. Merge matrix by topic

**M** = merged (it was the same thing). **K** = kept separate (similar, but a different scope). **R** = contradiction resolved.

| Topic | Sources | Decision |
|-------|---------|----------|
| Text contrast | Pro Max, Impeccable, Taste | **M** 4.5:1 normal text, 3:1 large text, 3:1 controls/icons/focus. **K** Taste asks for 7:1 for long-form reading text: kept as a recommended target, not a minimum. |
| System contrast | Apple (Emil) | **K** `prefers-contrast: more` and `prefers-reduced-transparency` are not in the others: added. |
| Touch areas | Pro Max 44pt/48dp, WCAG 24px, Taste 44px, Impeccable 44 + the 24px circle rule, Apple 10px hysteresis | **R** *Visual size* and *hit area* are separated. Visual: dense on desktop (32–40px). Hit area: always ≥24×24 (WCAG 2.5.8), ≥44×44 with `pointer: coarse`. This avoids "giant buttons on a Mac" without breaking touch. |
| Type scale | Pro Max (12…32), Tailwind (xs…4xl), Taste (h1 72/38, ≥1.3× per level), Impeccable (≥1.25× between dominant roles; operate 1.125–1.2 fixed) | **R** By mode: **Operate/Read** = fixed rem, ratio 1.2 (Major Third ≈1.25 for large headings). **Persuade/Experience** = fluid with `clamp()` and a rem maximum, ratio 1.25–1.333. Never uncapped `vw`. |
| Minimum text size | Pro Max 12/16, Taste 13, Impeccable 12 (body) / 11 (UI) | **M** Body 16px; metadata 13–14px; nothing interactive below 12px; nothing below 11px ever. |
| Line length | Pro Max 65–75, Taste 62, Impeccable 45–75, Emil 65 | **M** 45–75ch, target 60–66ch for prose. |
| Line height | Pro Max 1.5–1.75, Impeccable "depends on the font", Apple "inverse to size" | **M** Body 1.5–1.7; headings 1.05–1.25; always unitless; never `normal` (varies by OS). |
| Tracking | Emil -0.02em headings, Impeccable floor -0.04em, Apple "by size", Taste -0.5%…-4.5% | **M** Headings ≥40px: -0.01 to -0.03em; body 0; small labels +0.01em; uppercase +0.04–0.08em; floor -0.04em. |
| Spacing | Pro Max 4/8, Taste 4…128, Tailwind 0.25rem, Penpot 2…32 rem, Impeccable rhythm | **M** One scale: 2·4·8·12·16·20·24·32·40·48·64·80·96·128 (in rem). More space above a heading than below it. Rhythm, not monotony. |
| Durations | Pro Max, Impeccable, Taste, Emil | **M** feedback 100–160ms · hover 150ms · dropdown 150–250ms · modal/drawer 200–400ms · authored entrance 500–800ms. Exit ≈ 70–80% of the entrance. |
| Curves | Taste `(.2,.8,.2,1)`, Impeccable `(.16,1,.3,1)`, Emil `(.23,1,.32,1)`, Tailwind `(0,0,.2,1)` | **M** A single strong ease-out `cubic-bezier(.23,1,.32,1)`; in-out for on-screen movement `(.77,0,.175,1)`; drawer `(.32,.72,0,1)`; linear only for loops. Never ease-in in UI; never reflexive bounce. |
| Springs | Pro Max "prefer springs", Impeccable "no bounce", Apple damping 1.0 | **R** No real contradiction: critically damped springs (damping 1.0, no bounce) by default; a slight bounce (0.8) only if the gesture had momentum. |
| Press feedback | Taste .985, Emil .97, Pro Max .95–1.05 | **R** Inverse to size: small controls .97, large surfaces (cards) .985–.99. Never below .95. |
| Stagger | Pro Max 30–50ms, Emil 30–80ms non-uniform | **M** 30–60ms per item, total ≤ 300ms, only on rare entrances. |
| Scroll animation | Taste (banned except for one moment), Impeccable (one authored moment), Magic UI (blur-fade) | **M** Nothing fades in on scroll in apps. On landing pages, at most one authored moment, with content visible without JS. |
| Reduced motion | All | **R** Impeccable points out that killing everything at `0.01ms` destroys useful feedback; Emil says "less, not zero". Remove movement (transform/position) and keep short fades and color changes. |
| "AI" palette | Taste (no violet), Impeccable (ai-color-palette, cream-palette, dark-glow) | **M** One rule: no violet/cyan gradients, colored glows or reflexive cream backgrounds. If the brand asks for it, the brand wins. |
| Overused fonts | Taste (Inter, Roboto, Open Sans, Lato, Montserrat, Poppins, Space Grotesk, Plus Jakarta), Impeccable (Inter, Roboto, Fraunces, Geist, Plus Jakarta, Space Grotesk) | **R** Union of the lists, but it only applies to brand surfaces (Persuade/Experience). In apps (Operate) Impeccable allows system/familiar fonts: there, familiarity is a virtue. |
| AI copy | Taste copy tells, Impeccable (buzzwords, aphoristic cadence, em-dash, "theater") | **M** One list, extended with Spanish equivalents for Spanish-language products. |
| Icons | Lucide spec, Pro Max (no emoji, consistent stroke), Impeccable (no Unicode glyphs) | **M** One SVG set, 24px, 2px stroke (1.5px at ≥24px if the system asks for it), `currentColor`, `aria-hidden` when decorative. No emoji: they also render differently on Windows and Apple. |
| Forms | Pro Max (40+ rules), Taste (48px fields, 16px text, errors on submit), shadcn (`text-base md:text-sm`), Impeccable harden | **M** Visible label above, error under the field with `aria-describedby`, validate on blur/submit, never block paste, text ≥16px on touch (prevents iOS zoom). |
| Buttons: size | shadcn 36px, Pro Max 32/40/48, Taste 44/48 | **R** Adaptive tokens: `--control-h` 36px (fine, dense) · 40px (default) · 44px (touch). This is the central rule for the "buttons look huge on a Mac/iMac" problem. |
| Overlays | Radix, Floating UI, Impeccable, Emil | **M** Trapped focus + Esc + focus return + portal; collision-aware positioning with the `fixed` strategy; origin at the trigger (except modals, which are centered); modal = last resort. |
| Modal centering | shadcn (translate -50%), Floating UI (DPR rounding) | **R** `translate(-50%,-50%)` can blur text at 1.25x (Windows) or with odd sizes. MoonDesign centers with `inset: 0; margin: auto` or grid. |
| Toasts | Sonner, Pro Max, Emil | **M** 4–5 s, max. 3 visible, `aria-live="polite"`, never steal focus, pause on hover or when the tab is hidden, critical errors persist. |
| Drag & drop | dnd kit, Pro Max (WCAG 2.5.7 alternative), Emil/Apple | **M** Threshold before dragging, delay on touch, pointer capture, single-click + keyboard alternative, SR announcements. |
| Charts | Recharts, Pro Max, dataviz | **M** Type by data, visible legend, keyboard-accessible tooltip, alternative table, never color alone. |
| Tokens | Pro Max 3 layers, shadcn vars, Tailwind `@theme`, Penpot DTCG, Impeccable DESIGN.md | **M** Primitives → semantic → component, exportable to DTCG; documented in DESIGN.md. |
| Verification | Playwright, Storybook, Taste (widths), Impeccable (evidence: which engine), Emil (worst case) | **M** A real device matrix (Windows laptop, MacBook, iMac, iPhone, iPad), extreme data, and always stating which engine produced the evidence (Chromium ≠ Safari). |

## 3. What was left out (and why)

- **Taste: "one section per screen", random hero/palette shuffling, photo/direction rules**:
  specific to corporate sites generated from scratch. Kept as an option for Persuade mode,
  not as a universal rule.
- **Taste: shader/WebGL scene library and its gate**: a heavy kit, unrelated to improving existing projects.
- **Impeccable: CLI binary, live mode, report storage**: they depend on its executable. Its
  rules are included (ref 10) and MoonDesign's own scanner covers the mechanical part.
- **Pro Max: banner, logo, slides and CIP sub-skills**: outside the scope of "improve a project's design".
- **Emil: write-swift, animate-expo**: native iOS/Expo; only what applies to the web is referenced.
- **Magic UI: decorative effects** (meteors, aurora, border-beam, shimmer…): they match patterns
  Impeccable flags as "slop". Ref 13 lists them by mode with a verdict.
- **Penpot**: it is a design tool, not a library; its token model is what was taken.

## 4. What MoonDesign adds (it was in no repo)

The priority behind this skill — looking the same on a Windows laptop as on a Mac/iPhone/iMac — was
not covered in depth by any source. Ref 01 is original to MoonDesign: a mental model of CSS pixels
per device, vertical font metrics per OS, Windows scaling and browser zoom, scrollbars, Safari/iOS,
and the `moon-audit.mjs`, `moon-devices.mjs` and `moon-fontmetrics.py` scripts.
