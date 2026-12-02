# 13 · Recipes by stack and library

Detect the stack before recommending anything (`package.json`, `pubspec.yaml`, `composer.json`, loose HTML).
Never assume React. For stack guides: `python engine/scripts/search.py "<topic>" --stack <stack>`
(react, nextjs, vue, svelte, astro, nuxtjs, nuxt-ui, angular, laravel, html-tailwind, shadcn,
react-native, flutter, swiftui, jetpack-compose, threejs, wpf, winui, avalonia, uno, uwp, javafx, pyside6-qss).

## 1. Vanilla HTML/CSS/JS (no framework)

- Load `assets/moon-base.css` first; `--moon-*` tokens; `.moon-*` classes as the component base.
- Dialogs: `<dialog>` + `showModal()` (Safari 15.4+) — focus and Esc included; return focus yourself if the browser does not.
- Simple popovers: the `popover` attribute (Safari 17+); positioning with `@floating-ui/dom`
  (`computePosition` + `autoUpdate` + `flip/shift/offset/size`) or anchor positioning with a fallback.
- Animation: CSS transitions / `@starting-style`; programmatic with WAAPI (`el.animate()`) or
  vanilla `motion` (`import { animate, spring } from "motion"`).
- Toasts without a framework: a `role="status" aria-live="polite"` region + the defaults in ref 06 §7.
- Icons: `lucide` (`createIcons`) or an SVG sprite.
- If there is a service worker: when CSS/fonts change, version the assets (`?v=`) or the cache.

## 2. Tailwind CSS v4

- Preflight already handles: `text-size-adjust`, `font: inherit` on controls, `appearance: button` (iOS),
  date inputs in Safari, `img { max-width: 100% }`. Do not duplicate it.
- `hover:` already lives inside `@media (hover: hover)` → no sticky hover on iOS.
- Useful variants: `pointer-coarse:`, `pointer-fine:`, `motion-reduce:`, `motion-safe:`, `contrast-more:`,
  `forced-colors:`, `@container`/`@md:`, `supports-[...]:`, `max-md:`, `starting:`.
- Tokens in `@theme`; no repeated arbitrary values (`text-[13px]` in 20 places = a missing token).
- `antialiased` on `body`; `min-h-dvh` instead of `min-h-screen` if there are iPhones; `scrollbar-gutter`
  with the arbitrary utility `[scrollbar-gutter:stable]` on `html`.
- Adaptive controls: `h-9 pointer-coarse:h-11`, inputs `text-base md:text-sm`.

## 3. shadcn/ui

- Copy components into the project and adapt them (it is not a dependency): adjust the tokens in `globals.css` (`:root`, `.dark`).
- Dense desktop defaults (button `h-9`, input `h-9`): add `pointer-coarse:h-11` in apps used on touch.
- `DialogContent` uses `translate-x/y-[-50%]`: if you see blurry text on Windows at 125%, switch to centering with
  `inset-0 m-auto h-fit` (ref 06 §4).
- Use `data-slot` to style parts without breaking the API. `cva` for variants; `cn()`/`clsx` for conditional classes.
- Toasts with `sonner`; charts with `chart` (Recharts); forms with `field`/`form`.

## 4. Radix UI (primitives)

Use them when you need full accessibility in overlays/complex controls: Dialog, AlertDialog,
Popover, DropdownMenu, ContextMenu, Select, Tooltip (delay 700/skip 300), Tabs, Toggle, Slider,
ScrollArea, NavigationMenu. They already include: focus trapped and returned, Esc, click outside, portal, scroll
lock with scrollbar compensation, `hideOthers`, roving focus, typeahead, safe triangle,
`data-state` to animate in/out. Collision-aware positioning (`collisionPadding`,
`avoidCollisions`, `sticky`). Base UI is the modern unstyled alternative with a similar API.

## 5. Motion (Framer Motion)

```tsx
<MotionConfig reducedMotion="user" transition={{ type: "spring", duration: 0.35, bounce: 0 }}>
  <AnimatePresence>{open && (
    <motion.div initial={{ opacity: 0, scale: .96 }} animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: .98, transition: { duration: .15 } }} style={{ originY: 0 }} />)}
  </AnimatePresence>
</MotionConfig>
```

`layout` for layout transitions (FLIP), `whileTap={{ scale: .97 }}`, `drag` with `dragConstraints`
and `dragElastic`. Version ≥14.2 for accelerated `x/y`. Vanilla: `animate("#el", { x: 100 }, { type: "spring" })`.

## 6. Floating UI

```js
import { computePosition, autoUpdate, flip, shift, offset, size } from "@floating-ui/dom";
const cleanup = autoUpdate(ref, floating, async () => {
  const { x, y } = await computePosition(ref, floating, {
    strategy: "fixed", placement: "bottom-start",
    middleware: [offset(6), flip(), shift({ padding: 8 }),
      size({ apply({ availableHeight, elements }) { elements.floating.style.maxHeight = `${availableHeight}px`; } })],
  });
  const dpr = devicePixelRatio || 1, r = (v) => Math.round(v * dpr) / dpr;   // sharp at 1.25x / 2x
  Object.assign(floating.style, { transform: `translate(${r(x)}px, ${r(y)}px)` });
});
```

React: `useFloating`, `useInteractions` (`useHover` with `delay`, `useDismiss`, `useRole`,
`useListNavigation`, `useTypeahead`), `FloatingFocusManager`, `FloatingPortal`.

## 7. Sonner

`<Toaster position="bottom-right" richColors closeButton />` and `toast.success("Record saved",
{ action: { label: "Undo", onClick } })`. Defaults: 4s, 3 visible, 356px, gap 14, offset 24/16px,
`aria-live="polite"`, pauses when the tab is hidden, Alt+T shortcut to focus the region. Critical errors:
`duration: Infinity`.

## 8. dnd kit

Sensors with activation constraints (mouse 5px; touch 250ms/5px), `KeyboardSensor` always,
`announcements` in the interface language for screen readers, `DragOverlay` for the dragged element,
`touch-action: none` only on the handle, not on the whole card (so scrolling is not blocked).
Offer "Move up/down" buttons as an alternative.

## 9. Recharts

See ref 11. `ResponsiveContainer` with an explicit height; `accessibilityLayer`; formatting with `Intl`.

## 10. Lucide

`lucide-react` / `lucide-vue-next` / `lucide` (vanilla). `size`, `strokeWidth`, `absoluteStrokeWidth`.
Tree-shaking: import each icon by name.

## 11. Magic UI — verdict by mode

| Component | Operate (apps) | Persuade (landing) |
|---|---|---|
| blur-fade | Only on a single entrance, not on scroll | One moment, with reduced motion |
| number-ticker | Only if the value changes live | Fine once |
| bento-grid | Rarely | Fine if the content is genuinely uneven |
| dock, file-tree, terminal, safari/iphone/android (mockups) | Case by case (file-tree yes) | Mockups fine to show the real product |
| animated-theme-toggler, scroll-progress | Fine, discreet | Fine |
| marquee, border-beam, shine-border, shimmer-button, rainbow-button, meteors, aurora-text, animated-gradient-text, sparkles-text, retro-grid, grid/dot-pattern, light-rays, neon-gradient-card, typing-animation, hyper-text, confetti | ⛔ slop (ref 09) | Only if the brand/brief asks for it, one per page and with pause/reduced motion |
| progressive-blur | Fine on scroll edges | Fine |

## 12. Storybook

- One story per state (default, hover, focus, disabled, loading, error, empty, extreme data).
- Viewports with the matrix profiles (Windows 125% 1536, MacBook 1470, iMac 2240, iPhone 393, iPad 820).
- **Measure & Outline** (the `m` key) to see padding/margin and spot off-center elements.
- `@storybook/addon-a11y` for axe; interaction tests with `play`; visual tests (Chromatic) across browsers.

## 13. Penpot / Figma

Tokens in DTCG (ref 02 §6). Penpot: sets per theme, aliases, math; exports CSS. Keep the design file
and `DESIGN.md` in sync: the code is the source of truth if they differ, and that is documented.

## 14. Other recommended libraries (Emil)

cmdk (⌘K palette) · Base UI (primitives, Drawer) · input-otp · NumberFlow (animated figures) ·
Virtuoso (long lists) · next-themes (theme without a flash) · cva + clsx (variants) · zustand (state).
