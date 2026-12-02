# 08 · Motion (animation and micro-interactions)

Merged sources: Emil Kowalski (decision framework, durations, curves, components, gestures,
performance, debugging), Apple design (springs, interruptibility, velocity), Impeccable (motion
thesis per mode, timing, hover on a child, no bounce), Taste (tokens, distances, motion layers),
Pro Max (§7 animation), Motion (implementation), Magic UI (effects, ref 13).

## 1. Should it animate?

| Frequency of use | Decision |
|---|---|
| 100+ times/day (shortcuts, command palette, switching tabs with the keyboard) | **Never** |
| Dozens/day (hover, navigating lists) | Remove or reduce to the minimum |
| Occasional (modals, drawers, toasts) | Standard animation |
| Rare / first time (onboarding, celebration) | Can have delight |

Every animation has a nameable purpose: spatial continuity, indicating state, explaining,
feedback, avoiding abrupt changes. No purpose → remove it.

Per mode: **Operate** = feedback and state, 150–250ms, no loading choreography. **Persuade** = one
rehearsed authorial moment, not a fade on every section.

## 2. Durations

| Element | Duration |
|---|---|
| Press / button feedback | 100–160ms |
| Hover (in / out) | 150ms / 120ms |
| Tooltip, small popover | 125–200ms |
| Dropdown, select | 150–250ms |
| Modal, drawer, sheet | 200–400ms (up to 500 on a large phone) |
| Layout / view change | 300–500ms |
| Authorial entrance (hero, onboarding) | 500–800ms |

Exit ≈ 70–80% of the entrance. A dropdown at 180ms feels faster than at 400ms even when the load is the same.

## 3. Curves

```css
:root {
  --moon-ease-out: cubic-bezier(.23, 1, .32, 1);     /* entrances, UI: fast at the start */
  --moon-ease-in-out: cubic-bezier(.77, 0, .175, 1); /* movement within the screen */
  --moon-ease-drawer: cubic-bezier(.32, .72, 0, 1);  /* iOS-style drawers */
}
```

Tree: does it enter or exit? → ease-out. Does it move/transform on screen? → ease-in-out. Hover/color?
→ ease. Constant motion (progress, marquee)? → linear. **Never ease-in in UI.** No reflexive
bounce/elastic (`bounce-easing`).

## 4. Springs (gestures and interruptions)

- Critically damped by default: damping 1.0, response 0.3–0.4s (no bounce).
- A slight bounce (damping ~0.8 / `bounce: 0.1–0.3`) only if the gesture carried momentum (flick, throw).
- Motion: `{ type: "spring", duration: 0.5, bounce: 0.2 }` or `{ stiffness, damping, mass }`.
- Animate from the **presented** value (the current one on screen), never from the target; when reverting a
  gesture, keep the velocity. X and Y axes with independent springs.

## 5. Component physics

- Never `scale(0)`: enter from `scale(.95)` + `opacity: 0`.
- Press: `scale(.97)` on small controls, `.985–.99` on large surfaces.
- Small distances: card lift 2px, photo zoom 1.02–1.03, arrow 3px, menu drops 6px.
- Popovers and menus grow from their trigger (`transform-origin`); modals stay centered.
- Hover: the element stays still and a child moves (if the element itself moves, it escapes the
  pointer at the edge and flickers). Nothing pushes its neighbors.
- Entrances with `@starting-style` (Safari 17.5+) or CSS transitions, which are interruptible; keyframes
  only for predetermined sequences.
- A `blur(2px)` during a crossfade hides ugly intermediate states.
- Opacity + height together for lists that enter (Sonner pattern); `translateY(100%)` moves by the element's own size.
- Same path in and out (a toast that enters from the bottom exits at the bottom).
- Stagger 30–60ms per item, total ≤300ms, non-uniform if you want it to feel natural; only on rare entrances.

## 6. Performance

- Animate only `transform` and `opacity` (and bounded `clip-path`, `filter`). Never width/height/top/left/margin/padding.
- Never `transition: all`: list the properties.
- `will-change` only when you see the 1px jump or dropped frames, and remove it afterwards.
- Animated `blur()` ≤ 20px.
- CSS/WAAPI for predetermined motion (runs off the main thread); JS/springs for interactive motion.
- Do not drive child transforms with a CSS variable on the parent (it recalculates styles for all of them).
- Motion: `x`/`y` hardware-accelerated since 14.2; before that, use `transform` as a string.
- In React, write to `ref.current.style` during gestures, not to state.

## 7. Accessibility

```css
@media (prefers-reduced-motion: reduce) {
  :root { --moon-dur-move: 0ms; }   /* no movement */
  /* keep short fades (--moon-dur-fade) and color changes */
}
```

Motion: `<MotionConfig reducedMotion="user">` or `useReducedMotion()`. Animated hover only inside
`(hover: hover) and (pointer: fine)`. Nothing that moves for >5s without a pause. No flashing >3/s.

## 8. Banned (motion slop)

Fade/slide on every section on scroll · parallax on text · scroll-jacking · marquees without pause ·
pulsing dots without live data · fake blinking cursor · loading choreography in apps ·
3D tilt on cards · the same entrance effect on everything.

## 9. Debugging

Slow motion (duration ×2–5 or the DevTools animation inspector): do the colors cross cleanly?
does the curve brake abruptly? is the origin correct? are the properties in sync? Gestures: test
on the real device (iPhone over a cable + Safari Web Inspector). Review the next day with fresh eyes.
