# 10 · Audit, scoring and final checklist

Merged sources: Impeccable (audit 5 dimensions ×0–4, P0–P3, bands; polish: triage and order;
critique), Pro Max (canonical pre-delivery checklist, priorities 1–10), Taste (layered checklist,
"your eyes"), Emil (before/after/why review format). Added by MoonDesign: the
**Cross-device compatibility** dimension.

## 1. Scoring (6 dimensions × 0–4 = /24)

| # | Dimension | 0 | 2 | 4 |
|---|---|---|---|---|
| 1 | **Cross-device compatibility** (MoonDesign) | Breaks or changes size between Windows/Mac/iPhone | Works but with visible mismatches (centering, sizes, line breaks) | The same across the whole matrix; measured and stated |
| 2 | Accessibility | Fails WCAG A | Partial effort, serious gaps | Full AA, close to AAA |
| 3 | Performance | Layout thrash, nothing optimized | Some optimizations | Fast and light (CLS < 0.1) |
| 4 | System / theming | Everything hardcoded | Partial tokens | Complete tokens, correct dark mode |
| 5 | Responsive | Desktop only | Works with rough edges | Fluid, touch targets, real gestures |
| 6 | Design integrity | Systemic drift / slop | Several verified issues | Coherent, specific to the product |

Bands: 22–24 Excellent · 17–21 Good · 12–16 Acceptable (serious work needed) · 7–11 Poor · 0–6 Critical.

Severity of each finding:
- **P0 Blocker**: prevents completing the task (covered button, unreadable text, horizontal scroll that hides actions).
- **P1 Major**: serious difficulty or a WCAG AA violation; a visible mismatch between devices.
- **P2 Minor**: an annoyance with a workaround.
- **P3 Polish**: no real impact. Keep P3s few: a long tail buries what matters.

Format per finding: `[P?] Name — Where (file:line / component) — Dimension — Impact —
Standard (WCAG/rule) — Fix — On which devices it shows / which engine verified it`.

## 2. Fix order (triage)

1. Broken tasks, data loss, misleading state, inaccessible paths.
2. Missing states: loading, empty, error, success, disabled, permissions.
3. Flow, hierarchy, responsive, **cross-device compatibility**, system drift.
4. Visual and motion inconsistencies.
5. Code and asset cleanup.

Do not perfect one corner while leaving the rest below the same level.

## 3. Change review format (Emil)

| Before | After | Why |
|---|---|---|
| `font-size: 1.4vw` | `font-size: var(--moon-text-lg)` | It grew 46% on the iMac |
| `height: 48px; line-height: 48px` | `min-height: var(--moon-control-h); display: inline-flex; align-items: center` | Centering depended on OS metrics |
| `transition: all 300ms` | `transition: transform 200ms var(--moon-ease-out)` | Explicit properties |

## 4. Pre-delivery checklist (canonical)

### Cross-device compatibility
- [ ] DPR and zoom of the development machine checked (100%).
- [ ] No `vw` in font sizes without a `clamp` capped in rem; no `vh` in controls; no `100vw` in widths.
- [ ] Container with a maximum width: at 2240px (iMac) nothing grows, it only centers.
- [ ] Control height by pointer type; desktop buttons 32–40px.
- [ ] Text optically centered in buttons (offset ≤ 0.5px across the matrix) and font metrics checked.
- [ ] The webfont loads in every engine; `font-synthesis: none`; the real weights are loaded.
- [ ] `scrollbar-gutter: stable`; no centering jumps on Windows.
- [ ] Modals/popovers without `translate(-50%,-50%)` over text; rounded positions.
- [ ] iOS: inputs ≥16px, `dvh`, safe areas, `format-detection`, protected hovers.
- [ ] Safari prefixes present (`-webkit-backdrop-filter`, `-webkit-background-clip`, `-webkit-line-clamp`…).
- [ ] Headings with the same role identical across views; `text-wrap: balance`; card rows aligned.
- [ ] `moon-devices.mjs` matrix without P0/P1 findings; verification limits stated.

### Visual
- [ ] One type scale, one spacing scale, one radius scale and one shadow scale; no loose values.
- [ ] Icons from a single family, stroke and size by token; no emoji.
- [ ] Contrast measured in both themes and every state.
- [ ] Browser surfaces themed: text selection, caret, scrollbars, focus, underlines, tabular numbers.
- [ ] None of the patterns in ref 09.

### Interaction
- [ ] Every state of every control (ref 06 §0).
- [ ] Press feedback in ≤100ms; motion with tokens; reduced motion respected.
- [ ] Targets ≥24px (≥44 on touch); drags with an alternative.
- [ ] Full keyboard support; focus visible and never covered.

### Layout
- [ ] No horizontal scroll at 320px; tested at 375, 390, 768, 820, 1024, 1280, 1470, 1536, 1707, 2240.
- [ ] Nothing under fixed bars or safe areas; equal left/right edges.
- [ ] Text measure ≤ 75ch on large screens.

### Content and robustness
- [ ] Extreme data (ref 14 §4): long names, zero items, huge numbers, text without spaces.
- [ ] Copy in the product's voice; verb+object buttons; errors with cause+fix.
- [ ] No console errors; CLS < 0.1; images with dimensions.

### Your eyes
- [ ] Next to the quality reference of the field, does it look like a professional product? Does anything look
  crooked, clipped, cramped or "template-made"? What only shows when you look gets fixed by looking.
