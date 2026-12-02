# 02 · Tokens and "one system"

Merged sources: UI UX Pro Max (3 layers, components), shadcn (OKLCH variables, derived radii),
Tailwind v4 (`@theme`, 0.25rem scale), Penpot (DTCG, aliases, sets/themes, semantic z-index), Taste
(one system), Impeccable (DESIGN.md as the source of truth, `design-system-*` rules).

## 1. Principle: one system per product

One primary button shape, one secondary, one radius family, one card recipe, one link style,
one stroke weight, one type scale, one spacing scale, one icon set.
Every loose off-scale value is debt: it either becomes a token or is replaced by an existing one.

Classify each deviation before fixing it (Impeccable):

- **Missing token**: the system needs a reusable value → create it.
- **Loose implementation**: the component/pattern already exists → replace it.
- **Conceptual mismatch**: the flow or hierarchy differs from comparable areas → redesign that part.
- **Local defect**: incomplete or inconsistent → fix it in place.

## 2. Three layers

```
Component    --button-bg, --card-padding          (optional, per component)
Semantic     --color-primary, --space-section      (changes with the theme)
Primitive    --blue-600, --space-4                  (raw values, rarely change)
```

Components consume **semantic** tokens, never primitives or loose hex values. A dark theme remaps
semantic tokens and does not touch components.

## 3. MoonDesign base scales (in rem; 1rem = 16px by default)

```css
:root {
  /* Spacing — a single scale (2…128px) */
  --moon-space-0_5: .125rem; --moon-space-1: .25rem; --moon-space-2: .5rem; --moon-space-3: .75rem;
  --moon-space-4: 1rem; --moon-space-5: 1.25rem; --moon-space-6: 1.5rem; --moon-space-8: 2rem;
  --moon-space-10: 2.5rem; --moon-space-12: 3rem; --moon-space-16: 4rem; --moon-space-20: 5rem;
  --moon-space-24: 6rem; --moon-space-32: 8rem;

  /* Typography — Operate mode (fixed rem, ratio ~1.2). Persuade mode: see ref 03 */
  --moon-text-xs: .75rem;   /* 12 · minimum metadata */
  --moon-text-sm: .875rem;  /* 14 · dense UI, labels */
  --moon-text-base: 1rem;   /* 16 · body */
  --moon-text-lg: 1.125rem; /* 18 · emphasized body, card title */
  --moon-text-xl: 1.25rem;  /* 20 · h4 */
  --moon-text-2xl: 1.5rem;  /* 24 · h3 */
  --moon-text-3xl: 1.875rem;/* 30 · h2 */
  --moon-text-4xl: 2.25rem; /* 36 · app h1 */

  /* Radii — one family derived from a base (shadcn pattern) */
  --moon-radius: .625rem;
  --moon-radius-sm: calc(var(--moon-radius) * .6);
  --moon-radius-md: calc(var(--moon-radius) * .8);
  --moon-radius-lg: var(--moon-radius);
  --moon-radius-xl: calc(var(--moon-radius) * 1.4);
  --moon-radius-full: 9999px;

  /* Controls — by pointer type (ref 01 R4): fine 36px · default 40px · touch 44px (sm too) */
  --moon-control-h-sm: 2rem; --moon-control-h: 2.5rem; --moon-control-h-lg: 2.75rem;

  /* Layers — semantic, not 9999 */
  --moon-z-base: 0; --moon-z-sticky: 100; --moon-z-dropdown: 400; --moon-z-overlay: 500;
  --moon-z-modal: 600; --moon-z-toast: 700; --moon-z-tooltip: 800;

  /* Container */
  --moon-container: 80rem; --moon-gutter: clamp(1rem, 4vw, 2.5rem);
}
```

Elevation: a scale of 3–4 shadows (sm, md, lg) with a soft offset and blur; colored shadows with
zero offset are not elevation (Impeccable `dark-glow`).

## 4. Color as roles (details in ref 05)

Minimum roles: `background`, `surface`/`card`, `surface-2` (panels/sidebars), `foreground`,
`muted-foreground`, `border`, `input`, `ring`, `primary` + `primary-foreground`, `secondary`,
`accent`, `destructive`, `success`, `warning`, `info`. Every background role has its `-foreground`.

## 5. DESIGN.md (the project's source of truth)

If the project has no system document, create one while normalizing (`/moondesign system`):

```markdown
# DESIGN.md
## Mode: Operate | Persuade | Read | Experience
## Brand: (colors, fonts, logo, rules that must not change)
## Typography: families, loaded weights, scale by role (table)
## Color: light/dark primitives and semantics (table with measured contrast)
## Spacing, radii, shadows, layers
## Components: button (variants/sizes/states), input, card, modal, menu, toast, table
## Motion: durations, curves, what animates and what does not
## Compatibility: target browsers, device matrix, known exceptions
```

If the project already has a brand guide or project memory (colors, brand font), that guide
**wins**: the tokens are derived from it, not the other way round.

## 6. DTCG export (Penpot, Figma, Style Dictionary)

```json
{
  "color": { "primary": { "$type": "color", "$value": "#1E3A8A" },
             "on-primary": { "$type": "color", "$value": "#FFFFFF" } },
  "space": { "4": { "$type": "dimension", "$value": "1rem" } },
  "radius": { "base": { "$type": "dimension", "$value": "0.625rem" },
              "lg": { "$type": "dimension", "$value": "{radius.base}" } }
}
```

Penpot imports/exports this format with aliases (`{radius.base}`), math operations and sets per
theme. The engine (`engine/scripts/search.py … --design-system --tokens dtcg|css`) generates starting
tokens for new projects.

## 7. Tailwind v4 / shadcn

```css
@import "tailwindcss";
@theme {
  --font-sans: "Brand", "Brand Fallback", system-ui, sans-serif;
  --color-primary: oklch(0.32 0.12 265);
  --radius-lg: 0.625rem;
  --breakpoint-3xl: 120rem;
}
```

In shadcn, tokens live in `:root` / `.dark` of `globals.css` and are exposed with `@theme inline`.
Do not duplicate scales: if Tailwind already defines `--spacing`, use it; the `--moon-*` tokens are for
projects without a system or vanilla ones.
