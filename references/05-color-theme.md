# 05 · Color and theme

Merged sources: Impeccable (colorize: roles, strategy per mode, OKLCH, contrast per content type),
Taste (90–95% neutral, one accent, no violet, never #000), Pro Max (semantic tokens, dark mode that is
not inverted, 194 palettes by industry), shadcn (OKLCH, `-foreground` per role), Apple (materials,
`prefers-contrast`, `prefers-reduced-transparency`).

## 1. Strategy per mode

- **Operate**: restrained. Color encodes action, selection, state and orientation. The accent only on
  primary actions, the current selection and indicators. A second neutral layer for sidebars/toolbars.
- **Read**: neutral, high contrast, clear links.
- **Persuade / Experience**: color can take over large regions if the visual world calls for it, but
  with intent (one strong accent in one role, not sprinkled around).

General rule (Taste): the interface is 90–95% neutral; color comes from the brand, the content, the photos and
the data. A near-black ink (never pure `#000`) for text, lines at 12–15% of it.

## 2. Roles, not a swatch book

canvas · elevated surfaces · primary/secondary text · action/focus/selection · borders and
dividers · success/warning/error/info · data categories. Every background with its `-foreground`.

## 3. Color space

New palettes in **OKLCH** (`oklch()` since Safari 15.4): predictable lightness and chroma.
- Ramp: vary L in perceptually equal steps; lower the chroma near white and black.
- Prefer explicit colors over chains of transparencies (contrast becomes background-dependent).
- If the brand gives hex values (e.g. a blue and golds from a brand guide), convert them and derive the ramp without changing the brand hue.

Palettes by industry: `python engine/scripts/search.py "<industry> <tone>" --domain color` or
`--design-system` for a full system.

## 4. Contrast (measured, never by eye)

| Content | AA minimum | Recommended |
|---|---|---|
| Normal text | 4.5:1 | 7:1 for long-form reading (Taste) |
| Large text (≥24px or ≥18.66px bold) | 3:1 | 4.5:1 |
| Controls, meaningful icons, focus ring | 3:1 | |
| Placeholder | 4.5:1 | |
| Disabled | exempt, but legible | |

- On colored backgrounds, secondary text takes on the background's hue, never a generic gray (`gray-on-color`).
- Check every state (hover, focus, error, disabled), both themes, text over images, overlays.
- Color is never the only signal: add text, an icon, a shape or a position.

## 5. Dark mode

- Designed, not inverted. Elevated surfaces slightly lighter than the background (not black shadows).
- Desaturated/lighter tones for accents; measure contrast again.
- Borders and dividers visible in both themes.
- `color-scheme: light dark` on `:root` so native scrollbars, inputs and forms follow the theme.
- Avoid the flash on load: apply the theme class before the first paint (inline script in `<head>`).

## 6. Differences between screens

- Macs use the P3 gamut and high brightness; many Windows laptops are matte sRGB panels. Very
  saturated colors and very light grays are perceived differently. Separate surfaces with ΔL ≥ 0.03–0.04 or with a border.
- `@media (color-gamut: p3)` only if you want intentional P3 colors; the base value in sRGB.
- `prefers-contrast: more` → nearly solid backgrounds and defined borders.
- `prefers-reduced-transparency: reduce` → no blur, opaque surfaces.
- `forced-colors: active` (Windows High Contrast) → do not rely on `background-image` for
  information; use `border` as well as `box-shadow` for focus.

## 7. Color bans (anti-slop; ref 09)

Reflexive violet/lavender or cyan-on-dark gradients · gradient text · colored halos
(colored shadow with no offset) · radial "spotlight" glow behind the hero · "elegant" cream/beige background
by default · light or dark chosen by category instead of by context of use.
The brand can override any of these (except gradient text on data).
