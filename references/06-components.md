# 06 · Components

Merged sources: Pro Max (specs, states, state priority), shadcn (dense sizes, variants,
3px focus, `text-base md:text-sm`), Radix (overlay behavior), Floating UI (positioning),
Sonner (toasts), Taste (one pair of buttons, forms), Emil (press, origin, tooltips), Impeccable
(complete states, modal as a last resort).

## 0. Mandatory states for every control

default · hover (fine pointer only) · focus-visible · active/pressed · disabled · loading · error ·
success (if applicable) · selected/checked (if applicable) · read-only (different from disabled).
Priority when they overlap: disabled > loading > active > focus > hover > default.

## 1. Button

| Size | Height | Padding X | Text | Icon |
|---|---|---|---|---|
| xs | 24px (1.5rem) | 8px | 12px | 12px |
| sm | 32px (2rem) | 12px | 14px | 16px |
| **md (default)** | `var(--moon-control-h)` = 36px fine / 40px / 44px touch | 16px | 14px | 16px |
| lg | 44px (2.75rem) | 24px | 16px | 18–20px |
| icon | square of the matching height | 0 | — | 16–20px |

- Variants: primary (the only accent-filled one per view), secondary, outline, ghost, link, destructive.
  At most two button styles per view; a single primary action per screen.
- Text = verb + object ("Save invoice", "Send message"), never "Click here".
- `inline-flex` + `align-items: center` + `min-height`; no vertical padding; explicit `line-height`;
  label in a `<span>` with `text-box-trim` (ref 01 R5).
- Icon on the left: reduce the padding on that side (shadcn pattern `has-[>svg]:px-3`).
- `:active { transform: scale(.97) }` with `transition: transform 160ms var(--moon-ease-out)`.
- Loading: disable while the request is in flight, keep the width (the spinner replaces the
  icon or overlays it), `aria-busy="true"`. Do not disable submit before the user presses it:
  show what is missing when they press it.
- Disabled: native `disabled` or `aria-disabled="true"`, opacity .5, no hover.
- On mobile (<640px), the main action buttons can be full width.

## 2. Text field

- Height = `--moon-control-h` (≥44px on touch); 16px text on touch, 14px allowed with a fine pointer:
  `font-size: 1rem; @media (pointer: fine) { font-size: .875rem }` (or `text-base md:text-sm`).
- Visible label above with `for`; the placeholder is never the label.
- Persistent help below; error below with `aria-invalid="true"` + `aria-describedby`; the error
  states cause and fix ("Enter an email address with an @").
- Validate on blur or on submit, not while typing; once corrected, the error disappears instantly.
- Correct type: `type="email|tel|url|number"`, `inputmode`, `autocomplete` (name, email, tel,
  one-time-code, current-password, new-password).
- Never block paste. Show/hide password.
- Native select on mobile when possible; custom only with full accessibility (Radix Select).
- iOS: `appearance: none` only if you style the whole control (and restore the select arrow).
- After a failed submit: everything typed is kept; a focused error summary at the top with links to
  each field (if there are several), or focus on the first invalid field.

## 3. Card

- Padding 16–24px, radius `--moon-radius-lg`, a 1px border **or** a sm shadow (not both across whole rows:
  `gpt-thin-border-wide-shadow`).
- One height per row (grid `align-items: stretch`); aligned titles (subgrid or `min-height: 2lh`).
- Clickable card: the whole area is the link (absolute `::after` over the card), hover lifts a
  surface child 2px (not the card itself, so it does not run away from the pointer), visible focus on the card.
- Never cards inside cards. Never the icon-in-a-square + title + text template as page structure.

## 4. Modal / dialog

- Last resort: first try inline, a page of its own or a non-blocking side panel.
- Native `<dialog>` with `showModal()` or Radix Dialog: focus on open (first control or the title),
  Tab trapped inside, Esc closes, focus returns to the trigger, inert background, `aria-labelledby`.
- Centered **without** `translate(-50%,-50%)`: `position: fixed; inset: 0; margin: auto; height: fit-content;
  width: min(100% - 2rem, 32rem); max-height: calc(100dvh - 2rem); overflow: auto`.
- Scrim 40–60%, measured against the real background; `overscroll-behavior: contain`.
- Body scroll lock compensating for the scrollbar on Windows (`scrollbar-gutter: stable` or padding).
- On mobile, consider a bottom sheet (drawer) with a safe area.
- Confirm before closing with unsaved changes; never when there are none.

## 5. Menus, popovers, selects

- Collision-aware positioning: `flip`, `shift({ padding: 8 })`, `offset(4–8)`, `size()` to
  limit the height to the available space; `autoUpdate` on scroll/resize; coordinates rounded by DPR.
- They escape `overflow` (portal or `strategy: 'fixed'`).
- Keyboard: arrows, Home/End, typeahead, Esc, Enter/Space; roving focus (roving tabindex).
- Submenus with a safe triangle (Radix) so they do not close when the pointer moves diagonally.
- They animate from the trigger (`transform-origin` toward the trigger), 150–200ms ease-out, no `scale(0)`
  (from `scale(.95)` + opacity 0). Modals do not: they stay centered.

## 6. Tooltip

- Only complementary information, never essential (it does not show on touch).
- 500–700ms delay the first time; subsequent ones instant for ~300ms (Radix `skipDelayDuration`).
- Also opens on keyboard focus; Esc closes it; the pointer can travel over the content (hoverable).
- `role="tooltip"` + `aria-describedby`.

## 7. Toast (notification)

- Defaults (Sonner): 4 s, at most 3 visible stacked, 356px wide, 14px gap, 24px from the edge
  (16px and full width minus margins below 600px), swipe to dismiss at 45px.
- `aria-live="polite"`, does not steal focus; pauses under the pointer and when the tab is hidden.
- Critical errors: persistent until resolved or dismissed. Destructive actions: a toast with "Undo".
- It enters and exits on the same side.

## 8. Navigation

- Current item marked (color/weight/bar) + `aria-current="page"`.
- Mobile: bottom bar with ≤5 destinations with icon + text, or a full-screen menu; a 44×44 menu button
  with `aria-expanded`.
- Desktop: persistent sidebar in apps ≥1024px; opaque fixed header with a 1px line.
- Breadcrumbs in hierarchies of 3+ levels. Predictable back, keeps scroll position and filters.

## 9. Data table

Sticky header, right-aligned numbers with `tabular-nums`, sorting with `aria-sort`, 40px rows
(dense) / 48px (touch), zebra stripes or subtle dividers (not both), empty/loading/error states, on mobile
cards or scroll with a fixed first column. Virtualize from ~100 rows.

## 10. Empty, loading and error states

- Empty: explain what goes there and offer the action to fill it.
- Loading: a skeleton with the real shape of the content if it takes >300ms; no spinner in the middle of the content;
  do not show indicators for near-instant operations (<300ms).
- Error: what happened + how to continue (retry, edit, help); keep the context.

## 11. Badge / chip / tag

Height 20–24px, text 12px/500, padding 6–8px, `white-space: nowrap`; if a collection does not fit, it
wraps before shrinking; a "+N" must be operable. State never by color alone.
