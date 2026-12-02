# 01 · Cross-device compatibility (TOP PRIORITY)

The typical symptom: "it looks fine on my Windows laptop, but on my manager's (or client's) Mac /
iPhone / iMac the buttons look huge, the letters aren't centered inside the buttons, the text shifts
and the headings are inconsistent". It is not bad luck: these are concrete, measurable causes. This
guide explains them, shows how to diagnose them and gives the fix for each one.

Master rule: **design with a system that does not depend on the device** (rem + tokens + caps), and
**verify on a matrix of real devices**, not just on your screen.

---

## 1. Mental model: why the same CSS looks different

### 1.1 A CSS "px" is not a physical pixel

The browser works in CSS pixels. Each device converts physical resolution → CSS viewport
by dividing by its scale (devicePixelRatio, DPR).

| Device (default settings) | CSS viewport (full window) | DPR | Typical engine |
|---|---|---|---|
| 15.6" 1920×1080 Windows laptop (e.g. Lenovo Legion 5) at 125% (Windows recommends 125%) | **1536×864** (≈1536×730 usable in Chrome) | 1.25 | Chromium |
| 2560×1440 or 2560×1600 Windows laptop at 150% | **1707×960 / 1707×1067** | 1.5 | Chromium |
| MacBook Air 13" (M2–M4) | **1470×956** (older models 1440×900) | 2 | Safari / Chrome |
| MacBook Air 15" | 1710×1112 | 2 | Safari |
| MacBook Pro 14" | 1512×982 | 2 | Safari |
| MacBook Pro 16" | 1728×1117 | 2 | Safari |
| iMac 24" 4.5K | **2240×1260** | 2 | Safari |
| iMac 27" / Studio Display 5K | 2560×1440 | 2 | Safari |
| External 1080p monitor on a Mac | 1920×1080 | 1 (less crisp text) | Safari |
| iPhone SE (3rd gen) | 375×667 | 2 | WebKit (always, even "Chrome" on iOS) |
| iPhone 14/15/16 | 390–393 × ~660 visible (852 screen) | 3 | WebKit |
| iPhone Pro Max / Plus | 428–430 × ~740 visible | 3 | WebKit |
| iPad Air 11" / iPad Pro 11" | 820×1180 / 834×1194 | 2 | WebKit |

Direct consequences:

- **An iMac is ~46% wider in CSS pixels than a 125% Windows laptop** (2240 vs 1536). Any size tied to the
  viewport (`vw`, `vh`, `%` of the width, uncapped `clamp()`) grows there. It is cause no. 1 of "huge
  buttons and headings on the iMac".
- **Macs are 16:10, most Windows laptops 16:9**: relatively taller. Everything sized with `vh` (heroes,
  panels, buttons with `min-height: 8vh`) grows on a Mac.
- **A MacBook Air 13" is narrower (1470) than a 125% Windows laptop (1536)**: a heading that fits on
  one line on your screen can break into two on the Mac → "inconsistent headings", cards of different heights.
- **The iPhone is always WebKit**: Chrome, Edge and Firefox on iOS use Safari's engine. Testing
  "mobile Chrome" on your Windows laptop does not test the iPhone.

### 1.2 Your own environment may be fooling you

Before blaming the Mac, confirm your own machine is at its real scale:

```js
// In the Chrome console on your machine (project tab):
({ dpr: devicePixelRatio, viewport: innerWidth + "x" + innerHeight,
   screen: screen.width + "x" + screen.height, font: getComputedStyle(document.documentElement).fontSize })
```

- With Windows at 125% and browser zoom at 100%, `devicePixelRatio` must be **1.25** (1.5 if
  Windows is at 150%). If you get 1, 1.1 or 1.125, **your browser zoom is altered** (Ctrl + 0
  resets it). It is very common to lower the zoom to 80–90% because "everything looks big" on Windows, design
  that way, and then on the Mac (at 100%) everything looks gigantic.
- Also check Settings → Accessibility → Text size on Windows (it must be at 100% while
  designing) and Chrome's per-site zoom (magnifier icon in the address bar).
- Ask the other person for: the exact model, "Appearance: Default / More Space / Larger Text" in System
  Settings → Displays, the browser and its zoom (Cmd + 0 resets it).

### 1.3 Fonts have different vertical metrics per operating system

This is cause no. 1 of **"the letters are not centered in the buttons on a Mac"**.

A font stores three sets of vertical metrics:

- `hhea.ascender/descender/lineGap` → used by **macOS / iOS**.
- `OS/2.usWinAscent/usWinDescent` → used by **Windows**…
- …unless the `USE_TYPO_METRICS` bit (fsSelection bit 7) is set: then Windows uses
  `OS/2.sTypoAscender/Descender/LineGap`.

If those values disagree (very common in commercial, old or converted fonts), the text
sits higher or lower inside its line box depending on the system. You fix it "by eye"
with a `padding-top: 3px` on Windows and on the Mac it ends up off-center (or the other way round).

Fixes, best to worst:

1. **Normalize the font file** (make hhea = typo = win and set USE_TYPO_METRICS):
   `python scripts/moon-fontmetrics.py check font.woff2` and then `fix`. Works in every
   browser. ⚠ Check the license: the OFL with a "Reserved Font Name" and many commercial licenses
   restrict modifying the file; if you cannot, use points 2–3.
2. **`text-box: trim-both cap alphabetic`** on the button's inner label (Chrome 133+,
   Safari 18.2+, Firefox 154+; Baseline 2026). It trims the box to the cap height and baseline,
   so centering no longer depends on the metrics. It goes on a `<span>` with `display: block` (inside an
   `inline-flex` the text is an anonymous item and the button's trim does not reach it). Without support, the
   browser simply ignores it.
3. **`ascent-override` / `descent-override` / `line-gap-override`** in `@font-face`: they unify
   Chrome and Firefox across operating systems, **but Safari does not support them** (WebKit bug 219735). Useful only
   as a complement: `moon-fontmetrics.py css font.woff2` generates them with the Mac metrics by
   default (`--match mac`), so Chrome/Firefox end up like Safari — the only one that cannot be changed
   via CSS — and every browser matches; then the design is tuned only once.
4. Never: "magic" asymmetric `padding-top`, `line-height` equal to the button height to center, or
   `position: relative; top: 1px` on the label. They are tweaks calibrated for a single OS.

Measure the offset with `moon-devices.mjs`: the "optical centering" table gives the px the text sits
above or below the center **with the metrics of the system the script runs on**, and the
`font-metrics` rule **predicts the offset on Mac/iPhone**: it downloads the web fonts the page uses and
compares their hhea (Mac) metrics with the Windows ones. Verified: Playwright's WebKit on Windows uses
the Windows metrics (with the original Calibri it measured ascent 15/descent 4, same as Chromium), so
screenshots taken from Windows do not show this problem; the prediction does (Calibri: 1.47px
higher on Mac at 16px; after `fix`, 0px).

### 1.4 The font you see may not be the font the other person sees

- If the web font fails to load in Safari (format, CORS, a service worker with a stale cache, a badly
  declared `@font-face`), the Mac falls back to San Francisco / Helvetica and Windows to Segoe UI /
  Arial. These fonts have different widths and heights: text takes more room, auto-width buttons
  grow and headings break differently.
- System stacks (`system-ui, -apple-system, "Segoe UI", Roboto…`) **are different by
  design** on each OS. If you need identical measurements, use a self-hosted web font and verify it
  loads (`document.fonts.check('16px "MyFont"')`).
- **Missing weights**: if you ask for `font-weight: 600` and only loaded 400 and 700, each browser decides
  differently (synthesizes bold or picks the nearest). Load the real weights and use
  `font-synthesis: none`.

### 1.5 macOS draws text heavier

macOS applies "dilation" to its antialiasing: the same text looks heavier and slightly larger than on
Windows (ClearType). `-webkit-font-smoothing: antialiased` + `-moz-osx-font-smoothing: grayscale`
on `body` brings it closer to the Windows look (it only has an effect on macOS). shadcn/ui and Tailwind
apply it by default (`antialiased`). With light text on a dark background it is almost mandatory.

### 1.6 Scrollbars: 15–17px on Windows, 0px on a Mac

Windows reserves the scrollbar width; macOS and iOS overlay it. Effects you only see on Windows or
only on a Mac:

- `width: 100vw` includes the scrollbar → horizontal scroll on Windows. Use `width: 100%`.
- When going from a short page to a long one, centered content "jumps" ~8px on Windows.
  `html { scrollbar-gutter: stable; }` prevents it (on a Mac with overlay scrollbars it has no effect).
- A layout measured on a Windows laptop with a scrollbar is ~15px narrower than on the Mac.

### 1.7 Fractional pixels (1.25x / 1.5x) and Retina (2x / 3x)

- At 1.25x, a 1px border is 1.25 physical pixels: some get drawn as 1 and others as 2 → lines of
  uneven thickness. Do not use 0.5px borders (they disappear at 1x and 1.25x).
- `transform: translate(-50%, -50%)` on an element with an odd height or at a fractional DPR leaves the
  text on a half pixel → **blurry text on Windows**. Center modals with `inset: 0; margin: auto`
  or with grid (see `.moon-center` in `assets/moon-base.css`). Floating UI rounds by DPR for this reason.
- On Retina, 1x images look blurry: `srcset` with 2x (and 3x for iPhone), icons and logos in SVG.

### 1.8 Safari and iOS have behaviors of their own

| Problem | Symptom | Fix |
|---|---|---|
| Inputs with text <16px | iOS zooms in on focus and the page stays shifted | `font-size: max(16px, 1rem)` on touch (shadcn pattern: `text-base md:text-sm`). Never `maximum-scale=1`. |
| `100vh` | On iPhone it includes the browser toolbar: cut-off content / jumps | `min-height: 100vh; min-height: 100dvh;` (svh/lvh/dvh since Safari 15.4) |
| Phone numbers | iOS turns them into underlined blue links and shifts the alignment | `<meta name="format-detection" content="telephone=no">` and explicit `tel:` links where wanted |
| `:hover` on touch | The hover state "sticks" after a tap | Hovers inside `@media (hover: hover) and (pointer: fine)` (Tailwind v4 does it automatically with `hover:`) |
| Native buttons/inputs | iOS's own radius, shadows, inner padding and typography | Reset: `font: inherit; color: inherit;` and `appearance: button` on buttons; `appearance: none` only on fields you style completely |
| Text that grows on rotation | iOS inflates text in landscape | `-webkit-text-size-adjust: 100%; text-size-adjust: 100%` |
| Notch / island / home bar | Content under the notch or a covered bottom bar | `viewport-fit=cover` + `padding: env(safe-area-inset-*)` with `max()` |
| Virtual keyboard over fixed bars | A fixed bottom bar covers the input | `visualViewport` to reposition; or do not fix it on mobile |
| Double tap / delay | Delay on tap | `touch-action: manipulation` on controls |
| Scroll bounce | The modal drags the page behind it | `overscroll-behavior: contain` on the scrolling container |
| Emoji | Different glyphs and widths (Apple vs Segoe) | Do not use emoji as icons |
| Wide color (P3) | Saturated colors look more vivid on a Mac than on an sRGB Windows panel | Define colors in sRGB/OKLCH within sRGB; test P3 if the brand uses saturated colors |

### 1.9 Safari support for modern CSS (the floor so the Mac/iPhone does not break)

Default policy: **Baseline "widely available" + Safari ≥ 16.4** (iOS updates quickly).
Anything newer, always behind `@supports` or as progressive enhancement.

| Feature | Safari since | Note |
|---|---|---|
| `gap` in flexbox | 14.1 | Before that: margins |
| `aspect-ratio` | 15 | |
| `:focus-visible`, `:has()`, `<dialog>`, `@layer`, `oklch()`, `dvh/svh/lvh`, `accent-color` | 15.4 | |
| `inert` | 15.5 | |
| Container queries, `subgrid`, `overscroll-behavior` | 16 | |
| `color-mix()` | 16.2 | |
| `lh` unit | 16.4 | Useful to reserve N lines for a heading |
| Popover API | 17 | |
| `size-adjust` in `@font-face` | 17 | `ascent/descent/line-gap-override`: **not supported** |
| `text-wrap: balance`, `@starting-style` | 17.5 | |
| Unprefixed `backdrop-filter` | 18 | Before that: `-webkit-backdrop-filter` (always include it) |
| `text-box-trim` | 18.2 | |
| Always prefixed in Safari | — | `-webkit-background-clip: text`, `-webkit-line-clamp` (+ `display: -webkit-box`), `-webkit-user-select`, `-webkit-text-size-adjust`, `-webkit-hyphens` |

---

## 2. Implementation rules (the "how to fix it")

### R1 · Viewport and base

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="format-detection" content="telephone=no">
```

Load `assets/moon-base.css` (or its equivalent in the stack) **before** the project's styles. It lives
in `@layer`, so it does not override existing unlayered rules.

### R2 · Units: what to use for what

| What | Unit | Why |
|---|---|---|
| Font size | `rem` (tokens) | Respects user preferences; the same on every device |
| Spacing, control height, radii | `rem` (tokens) | Scales with the user's font, not with the screen |
| Borders, focus rings, thin shadows | `px` | They must stay crisp |
| Container width | `min(100% - 2*gutter, 80rem)` | A fixed cap: it does not stretch on the iMac |
| Text measure | `ch` (`max-width: 65ch`) | Depends on the font, not on the viewport |
| Screen heights | `dvh/svh/lvh` with a `vh` fallback | iOS |
| `vw` | Only inside `clamp(min-rem, rem + vw, max-rem)` and only for landing headlines | Uncapped, it grows on the iMac and shrinks on the iPhone |

Banned in working interfaces (apps, dashboards, forms): `font-size` in `vw`, controls with a
height in `vh`, paddings in `%` of the viewport. In **Operate mode** the scale is fixed rem.

### R3 · Capped containers, not stretched ones

```css
.moon-container { width: min(100% - 2 * var(--moon-gutter), var(--moon-container)); margin-inline: auto; }
```

On very wide screens (iMac, 2K/4K monitors), the content stays centered with margins; buttons
and text **do not grow**. If you want to use the width, add columns (more information),
not pixels (more size).

### R4 · Control height by pointer type (not by screen)

```css
:root { --moon-control-h: 2.5rem; }                       /* 40px by default */
@media (pointer: fine)   { :root { --moon-control-h: 2.25rem; } }  /* 36px mouse/trackpad */
@media (pointer: coarse) { :root { --moon-control-h: 2.75rem; } }  /* 44px touch */
```

The hit area grows without enlarging the drawing (`.moon-hit`, a 44px pseudo-element on
touch, 24px minimum always). A 56–64px tall button on desktop is almost always a unit
(vh/vw/%) or zoom mistake.

### R5 · A button recipe that centers the same on Windows and Mac

```css
.moon-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: .5rem;
  min-height: var(--moon-control-h);           /* min-height, not height: if the text grows, it grows */
  padding-inline: 1rem;                         /* no vertical padding: flex does the centering */
  font: 500 var(--moon-text-sm)/1.2 var(--moon-font-sans);  /* explicit line-height */
  white-space: nowrap;
}
.moon-btn > .moon-label { display: block; text-box: trim-both cap alphabetic; }
.moon-btn:has(> svg:first-child) { padding-inline-start: .75rem; } /* optical compensation with an icon */
```

And normalize the font metrics (1.3). Verify with `moon-devices.mjs`: the offset must be
≤ 0.5px on every profile.

### R6 · Consistent headings

- One type scale in tokens (`--moon-text-*`), mapped to roles (h1…h6, card title,
  label). Loose per-page `font-size` is banned.
- `text-wrap: balance` on headings; `text-wrap: pretty` on paragraphs.
- In card rows, align titles with grid/subgrid or reserve lines: `min-height: calc(2 * 1lh)`
  (`lh` unit, Safari 16.4+), so a card with a 1-line title and another with 2 stay even.
- `min-width: 0` on flex/grid children so text can wrap instead of pushing.
- Never a fixed height for text containers: `min-height` + padding.
- The same `margin-block` per heading role (tokens), more space above than below.

### R7 · Properly centered text

- `text-align: center` only on short text (≤ 2 lines). Long centered paragraphs look
  "misaligned" because every line starts at a different point.
- Icon + text: use `gap`, not spaces or loose `margin`s; icon size tied to the text
  (`1em`–`1.25em`) and `flex-shrink: 0`.
- Centering blocks: `margin-inline: auto` + `max-width`, or grid `place-items: center`. Never
  `left: 37%` or eyeballed margins.
- Centered content that "shifts" only on Windows → scrollbar (1.6).

### R8 · Fonts

```css
@font-face {
  font-family: "Brand";
  src: url("/fonts/brand-400.woff2") format("woff2");
  font-weight: 400; font-style: normal; font-display: swap;
}
/* Fallback with similar metrics: reduces the shift on load */
@font-face {
  font-family: "Brand Fallback"; src: local("Arial");
  size-adjust: 104%;           /* Safari 17+, Chrome, Firefox */
  ascent-override: 92%; descent-override: 24%; line-gap-override: 0%;  /* Safari ignores them */
}
:root { --moon-font-sans: "Brand", "Brand Fallback", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
body { font-synthesis: none; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }
```

- Self-host woff2; `preload` only the 1–2 critical variants; at most ~4 files.
- If the project has a service worker, bump the cache version when fonts change.
- `moon-fontmetrics.py css` prints the suggested `ascent/descent-override` values.

### R9 · Scroll and widths

```css
html { scrollbar-gutter: stable; }
.full-bleed { margin-inline: calc(50% - 50cqi); } /* with container-type on the parent; or a full-bleed grid */
```

Never `100vw` for block widths. For themed scrollbars use `scrollbar-width: thin;
scrollbar-color: …` (Chrome/Firefox) and `::-webkit-scrollbar` (Safari).

### R10 · Overlays that stay crisp and are not clipped

- Modals centered without `translate(-50%,-50%)` (1.7).
- Popovers/menus: collision-aware positioning (Floating UI or anchor positioning with a fallback),
  `fixed` strategy or a portal to escape `overflow: hidden`, coordinates rounded by DPR.

### R11 · Hover, focus and touch

- Hover only with `(hover: hover) and (pointer: fine)`; everything hover does must also be possible
  with touch and keyboard.
- `:focus-visible` with a 2–3px ring at 3:1 contrast; never `outline: none` without a replacement.
- `touch-action: manipulation` on controls; `-webkit-tap-highlight-color: transparent` + your own `:active` state.

### R12 · Colors that show on every screen

- "Almost white" surfaces (#F8F8F8 on #FFF) can disappear on a matte Windows laptop panel
  and show on the Mac (or the other way round). Separate surfaces with ΔL ≥ 0.03–0.04 in OKLCH or with a border.
- Measure contrast with computed values, not by eye: every screen deceives differently.

### R13 · Images

`srcset` with 1x/2x (3x for raster icons on iPhone), always `width`/`height` or `aspect-ratio`, SVG
for logos/icons, `loading="lazy"` below the first screenful, never on the hero.

### R14 · Zoom and text scaling

The interface must survive 200% zoom (WCAG 1.4.4) and reflow without horizontal scroll at 320 CSS px
(WCAG 1.4.10). If something only works at your exact zoom, it is badly built.

---

## 3. Diagnostic protocol (in this order)

1. **Your own environment**: confirm the real DPR and 100% zoom on your machine (1.2). Write down the Windows scale.
2. **The other device's data**: model, "Appearance" resolution, browser, zoom. If possible, a screenshot from them.
3. **Static scan**: `node scripts/moon-audit.mjs <folder>` → dangerous units, prefixes,
   fonts, viewport, hovers, etc.
4. **Device matrix**: `node scripts/moon-devices.mjs --url <url> --set cross` → Windows laptop vs
   MacBook vs iMac vs iPhone screenshots + measurements (overflow, touch areas, optical centering, headings that
   change line count, sizes that scale with the viewport, fonts that did not load).
5. **Font metrics**: `python scripts/moon-fontmetrics.py check <font>`.
6. **Fix the cause in the system** (tokens, base, components), not per-page patches.
7. **Re-verify** with the same matrix and compare before/after.

### Limits of verifying from Windows (always state them)

- Playwright's WebKit on Windows **is not macOS Safari**: it lacks Apple's system fonts and uses
  Windows rasterization **and vertical metrics**. It is good for layout, units,
  viewport, touch areas and engine bugs; vertical centering on a Mac comes from the
  `font-metrics` prediction (web fonts only; system fonts such as San Francisco cannot be analyzed
  from Windows).
- DPR emulation reproduces CSS sizes, not physical sharpness.
- Definitive evidence of the Mac/iPhone render: the real device (Safari → Develop → remote Web
  Inspector with an iPhone over cable), a real-device cloud (BrowserStack, LambdaTest)
  or a screenshot from the other person. Say it in the report: "verified on: Chromium 1.25x, emulated WebKit 2x; not
  verified: real Safari".
