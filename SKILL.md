---
name: moondesign
description: "MoonDesign — the definitive skill to improve, audit, redesign or polish the design of any project (web, app, dashboard, landing page, components, design system), with absolute priority on making it look THE SAME on every device: Windows at 125%/150% scaling (e.g. Lenovo Legion), MacBook, iMac, iPhone, iPad and Android. Use it when the user says something looks wrong on a Mac/iPhone/iMac, buttons are too big or too small, letters or text are off-center, headings are inconsistent, content overflows, or browsers/systems render differently; or when they ask to improve design, UI/UX, typography, color, layout, responsiveness, accessibility, animation, visual consistency, 'make it not look AI-generated', or invoke /moondesign. Works for requests in any language. Merges and deduplicates UI UX Pro Max, Taste Skill, Impeccable, Emil Kowalski skills, Penpot, shadcn/ui, Tailwind, Radix, Lucide, Motion, Magic UI, Floating UI, Sonner, dnd kit, Recharts, Storybook and Playwright, and ships a static scanner, a device matrix with screenshots and a font-metrics diagnostic."
argument-hint: "[audit|crossdevice|fix|system|typeset|layout|color|motion|a11y|harden|new] [path or URL]"
---

# MoonDesign

Improves the design of existing projects (or creates new ones) to commercial product quality, with
**cross-device consistency** as requirement number one. `<skill>` = the folder of this file
(`~/.claude/skills/moondesign`).

Principles:
1. **Same on every device.** If it only looks right on the screen of whoever built it, it is not done.
2. **System before patches.** Fix the cause (tokens, base, components), not each page.
3. **Refining preserves, redesigning replaces.** Improving respects the identity, brand, copy and
   everything out of scope. Replace the visual world only when the user asks for it.
4. **The brand and the brief win** over any aesthetic preference of this skill (except accessibility blockers).
5. **Evidence, not intuition.** Measure, capture and state which engine/profile was used to verify.

## Commands

| Command | What it does |
|---|---|
| `/moondesign <path/URL>` or `audit` | Full diagnosis with a /24 score, P0–P3 findings and a plan (changes nothing) |
| `crossdevice` | Windows ↔ Mac/iPhone/iMac compatibility protocol (ref 01) and fix |
| `fix` / `polish` | Applies the prioritized fixes and re-verifies |
| `system` | Creates or normalizes tokens + `DESIGN.md` (ref 02) |
| `typeset` · `layout` · `color` · `motion` · `a11y` | Focused pass (refs 03, 04, 05, 08, 07) |
| `harden` | Extreme data, empty/loading/error states, i18n (ref 14 §4, ref 06 §10) |
| `new` | New surface or project: visual direction with the engine + system + build |

No command: if there is a clear target, run `audit` and propose `fix`; otherwise ask which surface.

## Workflow

### 0. Context (always)
- Detect the stack (`package.json`, plain HTML, framework) and whether there is a service worker, PDF/print output or themes.
- Read `DESIGN.md`, the brand guide, existing tokens and the project memory (they may pin colors,
  fonts or rules such as "the redesign lives in `@media screen` so the PDF is untouched"). Respect them.
- Determine the surface **mode** (Impeccable): **Operate** (apps, dashboards, forms) ·
  **Read** (docs) · **Persuade** (landing/marketing) · **Experience** (portfolio). The mode decides
  type scale, density, color and motion.

### 1. Diagnosis (before touching anything)
1. **Environment**: confirm the DPR and zoom of the user's machine (ref 01 §1.2). Ask for the model/resolution
   of the device where it looks wrong if unknown.
2. **Static**: `node <skill>/scripts/moon-audit.mjs <project-folder>`
3. **Device matrix** (with the project's server running):
   `node <skill>/scripts/moon-devices.mjs --url <url> --set cross --out moondesign-shots/before`
   (`--list` for profiles; `--set all` for the full matrix; open `report.html` and the screenshots).
4. **Fonts**: the matrix already predicts the Mac offset of web fonts (`font-metrics`); for fonts
   the page does not load, or to apply the fix: `python <skill>/scripts/moon-fontmetrics.py
   check|fix|css <file>`. (Do not use `python -I`: it hides packages installed with `--user`.)
5. Look at the screenshots yourself: what can only be seen by looking is found by looking.

If Playwright/WebKit or fontTools is missing, **ask for permission before installing** (`npx playwright install
webkit`, `pip install fonttools brotli`); meanwhile the script uses the system Chrome/Edge and says so.

### 2. Plan
Score with the ref 10 rubric (6 dimensions, /24), list P0–P3 findings with file:line, and
group them by root cause (e.g. "8 findings come from using vw in typography"). Order: broken tasks →
missing states → compatibility/responsive/system → visual/motion → cleanup.

### 3. Apply (from the root to the leaves)
1. Base: viewport + `assets/moon-base.css` (or the stack's equivalent; Tailwind already ships preflight).
2. Tokens: spacing, type, radius, per-pointer control, layer and motion scales (ref 02).
3. Components: button, field, card, modal, menu, toast, table, navigation (ref 06).
4. Pages: layout, hierarchy, consistent headings, states (refs 03, 04).
5. Polish: motion, browser surfaces (selection, focus, scrollbars), copy (refs 08, 09).
Minimal, localized changes; do not rewrite what works. If there is a service worker, version the assets.

### 4. Verify
Repeat static + matrix (`--out moondesign-shots/after`), compare before/after, walk through with the keyboard,
200% zoom and reduced motion. If the project has a preview/server, look at the page in the browser.

### 5. Report
Score before → after · resolved and pending findings · screenshot pairs where the problem
was · **what was verified and with which engine**, and what was not (e.g. "real Safari not verified: WebKit
emulated on Windows does not reproduce macOS fonts") · next steps.

## Non-negotiable rules (compatibility first)

1. Viewport `width=device-width, initial-scale=1, viewport-fit=cover`; never block zoom.
2. Fonts, spacing and controls in **rem/tokens**; `vw` only inside `clamp(min-rem, rem + vw, max-rem)` and only for landing headlines. In Operate mode, a fixed rem scale.
3. **Capped** containers (`min(100% - 2*gutter, 80rem)`): on an iMac/4K nothing grows, it only centers.
4. Control height by **pointer type** (36px fine · 40px · 44px touch); hit area ≥24px, ≥44 on touch. Desktop buttons >56px = bug.
5. Button text centered with `inline-flex` + `align-items:center` + `min-height` + explicit `line-height`; label with `text-box: trim-both cap alphabetic`; never "magic" asymmetric padding or `line-height` = height.
6. Font metrics consistent across operating systems (moon-fontmetrics); self-hosted woff2 web font that **loads** in every engine; `font-synthesis: none`; real weights.
7. `-webkit-font-smoothing: antialiased`, `-webkit-text-size-adjust: 100%`, `scrollbar-gutter: stable`.
8. No `100vw` widths; `dvh/svh` with a `vh` fallback; safe areas on fixed bars.
9. No `translate(-50%,-50%)` on elements with text (blurry at 1.25x); popover positions rounded to the DPR.
10. iOS: inputs ≥16px on touch, `format-detection telephone=no`, hovers inside `(hover:hover) and (pointer:fine)`.
11. Safari prefixes where needed; modern CSS behind `@supports`/progressive enhancement (Safari 16.4 floor).
12. One type scale by role: same role = same size in every view; `text-wrap: balance`; aligned card rows.
13. Measured contrast (4.5 / 3 / 3), focus always visible, full keyboard support, reduced motion respected.
14. One system: one primary button per view, one radius family, one SVG icon set (no emoji).
15. No "AI-made" patterns (ref 09) unless the brand asks for them.

## References (load them per task)

| File | When |
|---|---|
| `references/00-sources-and-dedup.md` | What was taken from each repo, what was merged and why |
| `references/01-cross-device.md` | **Always** when devices differ; basis of `crossdevice` |
| `references/02-tokens-and-system.md` | Tokens, DESIGN.md, Tailwind/shadcn/Penpot (DTCG) |
| `references/03-typography.md` | Scales per mode, roles, measure, optical alignment, fonts |
| `references/04-layout-responsive.md` | Grid, rhythm, breakpoints, input vs screen, safe areas |
| `references/05-color-theme.md` | Roles, OKLCH, contrast, dark mode, display differences |
| `references/06-components.md` | Button, field, card, modal, menu, tooltip, toast, nav, table, states |
| `references/07-interaction-a11y.md` | Keyboard, focus, semantics, touch targets, gestures, drag and drop |
| `references/08-motion.md` | Animate at all?, durations, curves, springs, performance, reduced motion |
| `references/09-anti-slop-and-copy.md` | AI patterns (62 rules) and phrases to avoid (EN/ES) |
| `references/10-audit-checklist.md` | /24 rubric, severities, triage, pre-delivery checklist |
| `references/11-data-charts.md` | Charts, KPIs, Recharts |
| `references/12-icons-images.md` | Lucide, accessible icons, Retina images |
| `references/13-stack-recipes.md` | Vanilla, Tailwind v4, shadcn, Radix, Motion, Floating UI, Sonner, dnd kit, Magic UI, Storybook |
| `references/14-verification.md` | Device matrix, scanner, extreme data, evidence, CI |

## Search engine (UI UX Pro Max, included in `engine/`)

```bash
python <skill>/engine/scripts/search.py "<product> <industry> <style>" --design-system -p "Project"
python <skill>/engine/scripts/search.py "<topic>" --domain ux|style|color|typography|google-fonts|chart|icons|landing|gsap|product|web|react
python <skill>/engine/scripts/search.py "<topic>" --stack html-tailwind|react|nextjs|vue|svelte|shadcn|flutter|...
python <skill>/engine/scripts/search.py "<query>" --design-system --tokens css|dtcg
```

Queries of 2–5 terms with one intent; retry once, narrower; if there is no result, say so
and use this skill's rules. Results are recommendations: the brand, the brief and these rules
win. Full UX rule reference: `engine/quick-reference.md`; native app checklist: `engine/pro-rules.md`.

## Assets

- `assets/moon-base.css` — base layer in `@layer` (cross-platform reset, tokens, per-pointer
  controls, `.moon-btn`, `.moon-label`, `.moon-field`, `.moon-center`, `.moon-hit`, `.moon-container`…).
- `scripts/moon-audit.mjs` — static scanner (no dependencies).
- `scripts/moon-devices.mjs` — Playwright device matrix: screenshots + measurements + `report.html`.
- `scripts/moon-fontmetrics.py` — `check` / `fix` / `css` for vertical metrics (fontTools).

## Limits

- Do not modify font files without confirming the license allows it.
- Do not install packages or download browsers without the user's permission.
- WebKit on Windows ≠ Safari on macOS: say so; the final confirmation of font rendering happens on a real Apple device or a device cloud.
- Do not touch print/PDF styles if the project keeps them separate; isolate the redesign in `@media screen` when needed.
