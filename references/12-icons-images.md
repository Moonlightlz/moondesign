# 12 · Icons and images

Merged sources: Lucide (icon specification), Pro Max (icon rules: no emoji, consistent stroke,
sizes by token, 3:1 contrast; the `icons` domain), Impeccable (no Unicode glyphs, no
illustrations built from primitives), Taste (real logos in their colors, real photos, image budget).

## 1. Icons

- **One set** across the whole product (Lucide recommended: 24×24, 2px stroke, round joins and caps,
  `fill="none"`, `stroke="currentColor"`). Do not mix filled and outlined icons at the same hierarchy level.
- Sizes by token: 16px (in 14px text and sm/md buttons), 20px (lg buttons, navigation), 24px
  (touch navigation, empty states). Size tied to the text: `width: 1.25em; height: 1.25em`.
- Stroke: 2px by default; if you scale to 32–48px and want a constant stroke, `vector-effect:
  non-scaling-stroke` (Lucide `absoluteStrokeWidth`).
- Align with the text using `flex` + `align-items: center` + `gap`; `flex-shrink: 0`.
- Decorative next to text → `aria-hidden="true"`. Icon-only → a button with `aria-label` (and an optional tooltip).
  An icon with its own meaning → alternative text. Lucide already sets `aria-hidden` by default.
- 3:1 contrast if the icon informs or is a control.
- No emoji or Unicode glyphs (★ ✓ →) as an icon system: they depend on the OS font
  (Segoe UI Emoji vs Apple Color Emoji) and change size, color and alignment between Windows and Mac.
- Vanilla: `lucide` with `createIcons()` or inline SVG/sprite (`<use href="#id">`). React: `lucide-react`.
- Third-party logos: the official ones, in their colors, never redrawn or tinted.

Find icons/semantics: `python engine/scripts/search.py "<action>" --domain icons`.

## 2. Images

- `width` and `height` (or `aspect-ratio`) always → no layout shifts.
- `srcset` + `sizes` with 1x/2x (Retina) and 3x for small pieces on iPhone; no more than 2.2× the displayed width.
- AVIF/WebP; hero < 400KB, the rest < 250KB; `loading="lazy"` + `decoding="async"` below the first
  screen; the hero gets `fetchpriority="high"`, never lazy.
- Photos below the fold as `<img>`, not as `background-image` (those cannot be lazy).
- `object-fit: cover` with a focal point (`object-position`) planned for the mobile crop too.
- `<picture>` when the crop changes (art direction), not only the resolution.
- Logos and interface illustrations in SVG; if raster, export at 2× at least.
- Text always live, never baked into an image.
- No captions that explain or apologize for the image (Taste); credits in one line at the bottom if needed.
- Broken images or an empty `src` = a blocking defect.
