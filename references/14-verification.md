# 14 · Verification: device matrix, extreme data and evidence

Merged sources: Playwright (engines, descriptors, emulation, per-platform snapshots),
Storybook (viewports, measure, a11y, visual), Taste (widths 1440/1024/820/768/390/320, overflow
and touch-area checks), Impeccable (look at the render at real sizes; state which engine
produced the evidence; test gestures for real), Emil (break-ui: extreme data; slow motion).

## 1. Evidence rule

Every "it looks fine" claim says **where it was checked**: engine (Chromium/WebKit/Firefox), profile
(viewport + DPR), emulated or real. Chromium is not Safari. A resized screenshot proves layout, not
gestures or macOS fonts. Whatever was not verified is reported as a gap, never hidden.

## 2. Device matrix (`scripts/moon-devices.mjs`)

```bash
node scripts/moon-devices.mjs --url http://localhost:8977/ --set cross       # Windows laptop vs Mac/iMac/iPhone/iPad
node scripts/moon-devices.mjs --url http://localhost:8977/ --set all --full  # the whole matrix, full page
node scripts/moon-devices.mjs --url <url> --profiles windows-125,macbook-air-13,iphone-15 --out shots/before
node scripts/moon-devices.mjs --list                                         # list profiles and sets
```

| Profile | Viewport | DPR | Engine |
|---|---|---|---|
| `windows-125` | 1536×730 | 1.25 | Chromium |
| `windows-150` | 1707×826 | 1.5 | Chromium |
| `monitor-1080` | 1920×960 | 1 | Chromium |
| `macbook-air-13` | 1470×832 | 2 | WebKit |
| `macbook-pro-14` | 1512×858 | 2 | WebKit |
| `macbook-pro-16` | 1728×993 | 2 | WebKit |
| `imac-24` | 2240×1136 | 2 | WebKit |
| `ipad-air` | 820×1180 | 2 | WebKit, touch |
| `iphone-se` | 375×667 | 2 | WebKit, touch |
| `iphone-15` | 393×659 | 3 | WebKit, touch |
| `iphone-15-pro-max` | 430×739 | 3 | WebKit, touch |
| `pixel-7` | 412×839 | 2.625 | Chromium, touch |
| `reflow-320` | 320×640 | 2 | Chromium |

(Heights = window minus the browser bar.) If WebKit is not installed, the script emulates with
Chromium and flags it in the report; to install it: `npx playwright install webkit`.

What it measures on each profile: horizontal scroll and the elements causing it · touch targets <24px (and <44px
on touch) · clipped text · **optical centering of text in buttons** (with the font metrics
that engine uses) · inconsistent button heights and huge buttons (>56px on desktop) · heading
sizes per tag (non-uniform h1/h2/h3) · how many lines each heading takes (changes between
profiles) · declared fonts that did not load · images blurry for the DPR · console errors.
And across profiles: sizes that scale with the viewport (≥15% larger on the iMac than on the Windows laptop at the
same breakpoint). Plus a **macOS/iOS prediction** (`font-metrics`): it downloads the webfonts
declared in `@font-face` that buttons and headings use and computes, with `moon-fontmetrics.py`, how many
px the text will shift on a Mac compared with Windows (WebKit on Windows uses Windows metrics and does not
show it). It needs Python with `fonttools` and `brotli`; fonts from stylesheets on another domain without CORS
cannot be read.

Output: `moondesign-shots/<profile>.png`, `report.json` and `report.html` (side-by-side screenshots + findings table).

## 3. Static scan (`scripts/moon-audit.mjs`)

```bash
node scripts/moon-audit.mjs .                 # the whole project (ignores node_modules, dist, .git…)
node scripts/moon-audit.mjs src --json > audit.json
node scripts/moon-audit.mjs styles.css --strict   # exit 1 if there are errors (for CI)
```

Detects: missing viewport or blocked zoom · `vw` in font sizes without a cap · `vh` without `dvh` · `100vw` ·
`translate(-50%,-50%)` · fixed heights on controls and `line-height` = height · inputs <16px · hovers without a
media query · `outline: none` without `:focus-visible` · missing Safari prefixes · `@font-face` without
`font-display` / without woff2 / with overrides Safari ignores · missing `text-size-adjust`,
`font-smoothing`, `scrollbar-gutter`, `format-detection` · fixed bars without safe areas · arbitrary
z-index values · `transition: all`, `scale(0)`, `ease-in` · text <12px · gradient text ·
a count of hardcoded colors and `!important`.

## 4. Extreme data (break-ui)

Test every screen with: names of 60+ characters and of one letter · an email of 50+
characters without spaces · long URLs/IDs · an empty or `null` field · 0 items, 1 item, 1000 items · huge numbers
($ 12,345,678.90), negative and with decimals · long labels on buttons/tabs/badges · text in
another language (German +30%) and non-Latin scripts · emoji in user data · distant dates and "340 days ago"
(→ an absolute date after one week) · pluralization ("1 members" → `Intl.PluralRules`) · an image that
does not load · a no-permissions state · slow network / offline. The `break-ui` skill (if installed)
automates this with a "Demo data / Worst case" toggle.

## 5. Minimum manual walkthrough

1. Keyboard only (Tab, Shift+Tab, Enter, Space, Esc, arrows).
2. 200% and 400% zoom (reflow).
3. Reduced motion on (Windows: Settings → Accessibility → Visual effects → Animation effects; macOS: System Settings → Accessibility → Display → Reduce motion).
4. Dark theme, if there is one.
5. Real touch on at least one iPhone (or a simulator/BrowserStack) for gestures, the virtual keyboard and safe areas.

## 6. Comparing before/after

Save the matrix before touching anything (`--out moondesign-shots/before`) and afterwards (`--out moondesign-shots/after`).
In the final report, show the screenshot pairs for the profiles where the problem was and the
metrics table (centering, heights, heading lines) before vs. after.

## 7. Playwright in CI (optional)

```ts
// playwright.config.ts
projects: [
  { name: "windows-125", use: { viewport: { width: 1536, height: 730 }, deviceScaleFactor: 1.25 } },
  { name: "mac-safari", use: { ...devices["Desktop Safari"], viewport: { width: 1470, height: 832 } } },
  { name: "iphone", use: { ...devices["iPhone 15"] } },
]
// expect(page).toHaveScreenshot({ maxDiffPixelRatio: 0.01 }) — snapshots are stored per
// browser and platform because fonts and rendering differ: never compare Windows against macOS.
```
