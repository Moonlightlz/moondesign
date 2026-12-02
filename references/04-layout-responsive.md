# 04 · Layout and responsive

Merged sources: Impeccable (layout + adapt: squint test, rhythm, input ≠ screen, container
queries), Taste (equal edges, 12-column grid, `.wrap`, consistent splits), Pro Max (mobile-first,
breakpoints, z-index, safe areas, fixed content), Tailwind (rem breakpoints, pointer variants).

## 1. Before moving boxes: diagnosis

- **Squint test**: with the detail blurred, can you tell the primary element, the secondary one and the groups apart?
- **Grouping**: is related content close and different content apart, or are containers compensating for weak proximity?
- **Rhythm**: are there deliberate tight and wide intervals, or the same value everywhere (`monotonous-spacing`)?
- **Structure**: does the topology follow the content, or is it the default template (identical cards for everything)?
- **Density**: does it match the frequency of use and the mode?

## 2. Rules

- Group by meaning: proximity before boxes. Nested cards = always wrong (`nested-cards`).
- More space above a heading than below it (`heading-rhythm`).
- `gap` for the rhythm between siblings, instead of margins on children.
- **Equal edges**: every block starts on the container's left line or on a column and ends on
  the right line or on a column; nothing sticks out to one side only.
- **One container** for header, sections and footer: `width: min(100% - 2*gutter, 80rem); margin-inline: auto`.
- 12-column grid with a 24px gap (12–16px on mobile) for pages; app layouts with
  `grid-template-columns: [sidebar] 16rem [main] minmax(0, 1fr)`.
- `minmax(0, 1fr)` and `min-width: 0` on children so long content does not break the grid.
- Splits: text on the left, visual on the right, top-aligned, the same across the page (do not alternate by reflex).
- Nothing crosses the edge of its section; nothing is cut off with an ellipsis without a way to see the full text.
- Overlays escape `overflow` containers (portal / `position: fixed` / `<dialog>` / popover).
- z-index from the semantic scale (ref 02), never `9999`.

## 3. Breakpoints: by content, in rem

Tailwind v4: `sm 40rem (640)`, `md 48rem (768)`, `lg 64rem (1024)`, `xl 80rem (1280)`, `2xl 96rem (1536)`.

- Mobile-first: base styles for mobile, `min-width` to grow.
- Add a breakpoint where the design breaks, not per device model.
- Breakpoints in `rem/em`: if the user enlarges the font, the layout switches earlier (correct).
- Watch out: **a 125% Windows laptop (1536) falls into `2xl`; a MacBook Air (1470) into `xl`**. Check both sides of every breakpoint.
- Reusable components in different contexts → **container queries** (`container-type: inline-size`, Safari 16+).

## 4. Input, not screen size

```css
@media (pointer: fine)   { /* mouse/trackpad: desktop density */ }
@media (pointer: coarse) { /* touch: 44px targets, more separation */ }
@media (hover: hover) and (pointer: fine) { /* hover effects */ }
@media (hover: none) { /* no hover: visible :active states */ }
```

There are touch laptops and iPads with keyboards: never infer the input from the width.

## 5. Adapting by context

- **Mobile**: one column; bottom navigation or a full-screen menu; bottom sheets instead of
  complex dropdowns; actions within thumb reach; main content first; tables → cards or
  horizontal scroll with a fixed first column.
- **Tablet**: two columns, master-detail, adapts to orientation; touch and pointer.
- **Desktop**: several columns, visible side navigation, keyboard shortcuts, context menus,
  multi-select; a **maximum width** (do not stretch to 4K).
- **Large screens (iMac, 2K, 4K)**: more columns or panels, not more size. The container stays at its cap.
- **Print**: if the project prints (PDFs, reports), isolate the screen redesign in
  `@media screen` and check that `@media print` does not change.

## 6. Safe areas and fixed elements

```css
.bottom-bar { padding-bottom: max(1rem, env(safe-area-inset-bottom)); }
.app-header { padding-top: env(safe-area-inset-top); }
main { padding-bottom: calc(var(--bar-h) + env(safe-area-inset-bottom)); } /* nothing ends up under the bar */
```

Requires `viewport-fit=cover`. Keyboard focus is never hidden under a fixed header
(`scroll-padding-top: var(--header-h)`; WCAG 2.4.11).

## 7. Tables and data

- Desktop: a real table with a sticky header (`position: sticky; top: 0`), numbers right-aligned with `tabular-nums`.
- Mobile: `display: block` + a `data-label` per cell, or horizontal scroll with an indicator.
- Rows ≥ 40px on dense desktop, ≥ 48px on touch.

## 8. Layout verification

Minimum widths to check: 320, 375, 390, 768, 820, 1024, 1280, 1470 (MacBook Air), 1536 (Windows laptop
at 125%), 1707 (Windows at 150%), 2240 (iMac). Plus 200% zoom. `scripts/moon-devices.mjs` covers the matrix.
