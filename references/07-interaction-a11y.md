# 07 · Interaction and accessibility

Merged sources: Pro Max (§1 accessibility, §2 touch, §9 navigation), Radix (focus, layers,
keyboard), dnd kit (sensors, announcements), Emil/Apple (immediate response, gestures, interruptibility),
Impeccable (a11y audit, real touch gestures), Taste (access: names, focus, skip link).

## 1. Keyboard and focus

- Everything operable with a pointer is operable with a keyboard. Tab order = visual order; no `tabindex > 0`.
- `:focus-visible` with a 2–3px ring, 3:1 contrast, that does **not** animate; never `outline: none` without a replacement.
- A "Skip to content" link as the first focusable element.
- Focus is never hidden by fixed headers/footers or banners (WCAG 2.4.11): `scroll-padding`.
- On a route change in an SPA, move focus to the main content or the h1.
- Composite groups (tabs, toolbars, menus, listbox, grid): a single Tab enters, arrows move (roving tabindex).
- Shortcuts: do not steal system or accessibility shortcuts; show ⌘ on Mac and Ctrl on Windows.

## 2. Semantics

- `<button>` for actions, `<a href>` for navigation. Never a clickable `div`.
- Landmarks: `header`, `nav`, `main`, `footer`; one `h1` per view; headings without skipped levels.
- Correct `lang` on `<html>`.
- Images: descriptive `alt` if they inform, `alt=""` if they decorate. Decorative icons `aria-hidden="true"`;
  icon-only buttons with `aria-label`.
- Exposed states: `aria-expanded`, `aria-pressed`, `aria-selected`, `aria-current`, `aria-invalid`, `aria-busy`.
- Live regions: a single `role="status"`/`aria-live="polite"` region for messages; `role="alert"` only for urgent errors.

## 3. Touch and pointer targets

- Hit area ≥ 24×24 CSS px always (WCAG 2.5.8), ≥ 44×44 with `pointer: coarse`.
- Spacing ≥ 8px between touch targets.
- Enlarge the area without enlarging the drawing:

```css
.moon-hit { position: relative; }
.moon-hit::before { content: ""; position: absolute; inset: 50% auto auto 50%;
  width: max(100%, 24px); height: max(100%, 24px); translate: -50% -50%; }
@media (pointer: coarse) { .moon-hit::before { width: max(100%, 44px); height: max(100%, 44px); } }
```

## 4. Immediate response (Apple/Emil)

- Feedback on press (`pointerdown`/`:active`), not on release; ≤100ms.
- Remove artificial delays from the input path (unnecessary debounces, timers, the 300ms tap delay).
- During a drag or slider, the UI follows the finger 1:1 the whole time, not only at the end.
- Never block interaction during an animation; every animation is interruptible.

## 5. Gestures and dragging

- A threshold before committing to a direction (~5–10px). dnd kit: mouse 5px distance; touch 250ms
  delay with 5px tolerance; over text inputs 200ms.
- Pointer capture (`setPointerCapture`) when starting; ignore extra touches during the drag.
- Dismiss by velocity (a "flick" is enough, ~0.11 px/ms), not only by distance.
- Edges with progressive resistance (rubber-band), not walls.
- Correct `touch-action` on the drag surface (`none` or `pan-y` depending on the axis); clear the
  state on `pointercancel`/`lostpointercapture`/`blur`.
- **Every drag action has an alternative** with a single click and with the keyboard (WCAG 2.5.7), plus
  screen reader announcements (dnd kit `announcements`).
- Do not hijack system gestures (swipe back, control center, pinch-zoom).

## 6. Accessible forms (summary; details in ref 06 §2)

Visible labels · help and error linked with `aria-describedby` · focusable error summary ·
`autocomplete` · allow paste and password managers (WCAG 3.3.8) · do not ask for what was already given (3.3.7).

## 7. Motion and preferences

- `prefers-reduced-motion: reduce`: remove movement/scaling/parallax; keep short fades and color changes.
- Content that moves on its own for >5s (carousels, marquees): a pause button; it stops on focus or with reduced motion.
- `prefers-contrast`, `prefers-reduced-transparency`, `forced-colors` (ref 05 §6).

## 8. Zoom, text and orientation

200% zoom without loss (1.4.4); reflow at 320px (1.4.10); increased text spacing without clipping
(1.4.12); free orientation (1.3.4); Dynamic Type / the user's font size respected (rem).

## 9. Help and consistency

Repeated help in the same relative place (3.2.6); navigation in the same place on every page;
consistent terminology; destructive actions kept apart, in semantic red and with confirmation or undo.

## 10. Quick check

Walk the flow with the keyboard only · with a screen reader (NVDA on Windows, VoiceOver on Mac/iPhone:
Cmd+F5 / triple-click the side button) · at 200% zoom · with reduced motion · on a real touch device. Storybook
`@storybook/addon-a11y` or axe in Playwright for the mechanical part; the rest is checked by looking.
