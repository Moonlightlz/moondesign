# 03 · Typography

Merged sources: Pro Max (scale, weights, line-height), Taste (sizes by role, 13px minimum, 62ch,
weights 400/500, no tracking on small caps), Impeccable (mode, ratio ≥1.25 between dominant
roles, 45–75ch, balance/pretty, optical alignment, metric fallbacks, 62 type rules),
Emil/Apple (tracking by size, tabular-nums), Tailwind (paired line-heights).

## 1. Choose by mode

| Mode | Scale | Ratio | Families |
|---|---|---|---|
| **Operate** (apps, dashboards, admin, forms) | **fixed** rem (no `clamp`) | 1.125–1.2 (more roles, less contrast) | One well-tuned family is usually enough; system fonts allowed |
| **Read** (docs, articles) | fixed rem or gently fluid | 1.2–1.25 | One or two (text + headings) |
| **Persuade** (landing, marketing) | fluid with `clamp()` and a **rem cap** | 1.25–1.333 | Display + text with fixed jobs; never three |
| **Experience** (portfolio, gallery) | free, but capped | depends on the work | Whatever the work calls for |

Safe fluid scale (it does not grow without limit on an iMac):

```css
--moon-h1: clamp(2rem, 1.2rem + 2.4vw, 3.5rem);   /* 32 → 56px, fixed cap */
--moon-h2: clamp(1.5rem, 1.1rem + 1.4vw, 2.5rem);
```

Always `rem + vw` (with `vw` alone, the user's zoom does not enlarge it: fails WCAG 1.4.4).

## 2. Sizes by role (reference)

| Role | Operate | Persuade (desktop / mobile) | Weight | Line height | Tracking |
|---|---|---|---|---|---|
| Display / hero h1 | 2–2.25rem | 3.5–4.5rem / 2.25–2.5rem | 500–700* | 1.05–1.15 | -0.02 to -0.03em |
| Page h1 | 1.875–2.25rem | 3rem / 2rem | 600–700 | 1.15–1.2 | -0.02em |
| h2 | 1.5–1.875rem | 2.25–3rem / 1.75rem | 600 | 1.2 | -0.01em |
| h3 / card title | 1.125–1.25rem | 1.25–1.75rem | 600 | 1.3 | 0 |
| Body | 1rem (0.875 in dense tables) | 1–1.125rem | 400 | 1.5–1.7 | 0 |
| Label / button | 0.875rem | 0.875–1rem | 500 | 1.2 | 0 to +0.01em |
| Metadata / help | 0.75–0.8125rem | 0.8125–0.875rem | 400–500 | 1.4 | +0.01em |

\* Taste prefers headings at 400–500 carried by size and tracking; Pro Max 600–700. Both are valid: the
weight is set by the font and the brand. What is not valid: large headings in extreme bold plus wide tracking.

Minimums: nothing interactive below 12px; nothing below 11px ever; body 16px; on touch, inputs ≥16px.

## 3. Hierarchy

- Each level at least ~1.2× the next (1.25× between the dominant heading and the body). If two roles
  differ less than that, merge them or differentiate them with weight/color/space (`flat-type-hierarchy`).
- Build hierarchy with **size + weight + space + tone** together, not size alone.
- One size per element type across the whole interface (all card titles the same, all figures the same).
- A figure or statistic is never larger than its section's h1/h2.
- Sequential headings (h1 → h2 → h3), no skipped levels.

## 4. Reading

- Measure 45–75ch (target 60–66ch): `max-width: 65ch`.
- Line height inverse to the measure: wider → more line height.
- Light text on dark: +0.05 line height, +0.01em tracking, and one more weight step if the font needs it.
- Paragraphs: space between paragraphs **or** indentation, not both.
- Uppercase only on short labels, with +0.04–0.08em tracking. Never uppercase paragraphs.
- No justified text without hyphenation in narrow columns (rivers of white).

## 5. Line breaks

```css
h1, h2, h3, h4, .title { text-wrap: balance; }   /* Safari 17.5+, progressive */
p, li, figcaption { text-wrap: pretty; }          /* avoids a single word on the last line */
.id, .url, .email { overflow-wrap: anywhere; }    /* never word-break: break-all in prose */
```

A number is never separated from its unit (`250&nbsp;W`, `$&nbsp;120`). Manual breaks only between
sentences and checked at every width.

## 6. Optical alignment (text centered in buttons/badges)

- `text-box: trim-both cap alphabetic` on the label's `<span>`, not on the `inline-flex`.
- For the fallback, `size-adjust` = web font cap height / fallback cap height.
- Judge the rendered component: centered capitals are not the same as a centered word (the
  lowercase letters live at the x-height, lower down). Check real labels at every size.
- Root cause across operating systems: vertical metrics (ref 01 §1.3) → `scripts/moon-fontmetrics.py`.

## 7. Numbers

`font-variant-numeric: tabular-nums` in tables, prices, counters, timers (keeps the text from
"jittering"). `lining-nums` in interfaces; `oldstyle-nums` only in editorial prose.

## 8. Font loading (summary; details in ref 01 R8)

Self-hosted woff2 · `font-display: swap` (or `optional` if the shift bothers more than the font) ·
preload 1–2 critical files · only the weights used · `font-synthesis: none` · fallback with tuned
metrics · ≤ 4 files · verify it loaded in each browser.

## 9. Overused fonts (brand surfaces only: Persuade/Experience)

Avoid as the main voice by reflex: Inter, Roboto, Open Sans, Lato, Montserrat, Poppins, Space
Grotesk, Plus Jakarta Sans, Geist, Fraunces, and giant italic serifs (Recoleta, Playfair, Newsreader
italic) in heroes. If the brand already chose one, **the brand wins**. In Operate, familiar is a virtue.

To choose pairings: `python engine/scripts/search.py "<style> <industry>" --domain typography` and
`--domain google-fonts`.
