# 09 · Anti-slop ("made by AI" patterns) and copy

Merged sources: Impeccable (craft floor + 62 rules, the "slop" family), Taste (house rules, 1st and 2nd
generation copy tells, "never"), Pro Max (no emoji as icons), Magic UI (effects catalog, see the verdicts
in ref 13). The brand and the brief can override any of these **except** the ones marked ⛔.

## 1. Page structure

- Identical icon-in-a-square + title + text cards as the structure (`icon-tile-stack`).
- Cards inside cards (`nested-cards`).
- Hero-metric template: big number + small label + stats + accent.
- ⛔ Kicker/eyebrow: a tiny letter-spaced uppercase label above a heading (`kicker-above-heading`,
  `hero-eyebrow-chip`). The heading stands on its own.
- Section numbers 01/02/03 when the sequence tells nothing (`numbered-section-labels`).
- A modal for a task that does not need to interrupt.
- A row of 3–4 figures with one-word labels under the hero (`copy-stat-strip`) with made-up data.
- A full-sentence h1 at display size that eats the whole first screen (`oversized-h1`).

## 2. Surface

- ⛔ Gradient text (`gradient-text`), especially on headings and figures.
- Violet/lavender or cyan-on-dark gradients (`ai-color-palette`); a reflexive cream background (`cream-palette`).
- Colored halos: a colored shadow with no offset, a radial glow behind the hero (`dark-glow`, `radial-halo`, `radial-spotlight-glow`).
- Glass/blur as decoration rather than as a material with a purpose.
- A colored bar on only one side of a rounded box (`side-tab`, `border-accent-on-rounded`).
- A hard offset shadow without blur outside a neo-brutalist world (`hard-offset-shadow`).
- A thin border + a wide shadow on every card in a row (`gpt-thin-border-wide-shadow`).
- Thin-line grid backgrounds or repeated stripes as decoration (`codex-grid-background`, `repeating-stripes-gradient`).
- Sparklines, progress rings and softly shadowed rectangles instead of real content.
- Monospace as a "technical" costume (only for code, data and measurements).
- A system display font (Impact, Arial Black) as the voice of a brand of its own.
- ⛔ Emoji or Unicode glyphs as an icon system (they also look different on Windows and Apple).
- Illustrations assembled from SVG primitives (`shape-assembled-illustration`); geometric masks imitating silhouettes (`organic-clip-path`).
- An image buried under a nearly opaque wash (`buried-raster`).
- Extreme negative tracking that distorts letters (`extreme-negative-tracking`); a giant italic serif in the hero (`italic-serif-display`).

## 3. Motion

Bounce/elastic (`bounce-easing`) · a pulsing dot without live data (`pulsing-dot`) · a fake blinking
cursor (`blinking-cursor`) · marquee (`marquee`) · a fade on every section on scroll · content
invisible if the "reveal" JS fails (`content-hidden-at-rest`) ⛔.

## 4. Quality (not slop, these are defects)

`low-contrast`, `gray-on-color`, `line-length` (>80ch), `cramped-padding`, `body-text-viewport-edge`
(<16px from the edge; 12px at ≤480px), `tight-leading` (<1.3), `skipped-heading`, `heading-rhythm`,
`justified-text`, `straggler` (widow), `unbalanced-heading`, `tiny-text` (<12px), `undersized-ui-text`
(<11px), `all-caps-body`, `wide-tracking` (>0.05em in body text), `text-overflow`, `text-occlusion`,
`repeated-container-text`, `clipped-overflow-container`, `edge-flush-cards`,
`first-viewport-column-overflow`, `broken-image` ⛔, `script-error` ⛔, `flat-type-hierarchy`,
`monotonous-spacing`, and the system ones (`design-system-font|color|radius|font-size`: values outside DESIGN.md).

## 5. Copy: phrases that give the AI away

**Banned words (each one replaces a fact):**
delve, tapestry, testament to, realm, embark, beacon, multifaceted, paradigm, myriad, plethora,
meticulous, intricate, elevate, unlock, unleash, empower, harness, supercharge, seamless, effortless,
cutting-edge, revolutionary, transformative, holistic, next-level, world-class, best-in-class,
game-changer, state-of-the-art, bespoke, synergy, leverage, reimagine, powerful, robust, nestled,
unparalleled, streamline, enterprise-grade, innovative (without saying what), ecosystem/journey/landscape (as metaphors).

**Stock phrases:** "In today's fast-paced world", "Discover the power of", "The future of X is
here", "Say goodbye to", "Whether you're A or B", "Join thousands of", "Imagine a world where", "Ready to
transform…?", "Look no further", "X made simple", "just one click away", "It's not just X, it's Y".

**Leftovers:** "Sure!", "I hope this helps", "[Company name]", lorem ipsum, `{{tokens}}`,
visible markdown asterisks or `##` ⛔.

**Shapes:** a trailing participle clause (", ensuring a seamless experience"), question-and-answer
("The result? Three hours saved."), the colon reveal, repeated two-fragment headings "X. Y.",
aphoristic cadence ("It's not a feature. It's a platform."), too many em dashes,
exclamation marks in body text, "theater" as a put-down, made-up specifics (hours,
percentages, batches) that nobody provided.

**What to do instead:** the heading names the category and who it is for; one hard fact on the first screen; a
noun in every heading; verb + object buttons; errors with cause + fix; the product's voice, not
a warm-ironic "house voice" for everyone. Nothing invented: if there is no fact, write a simpler sentence.

### Spanish-language products

When the interface copy is in Spanish, the same rule applies to these words and phrases:

- **Words:** potenciar, impulsar tu negocio, llevar al siguiente nivel, revolucionario, de vanguardia,
  sin fisuras, sin esfuerzo, solución integral, a la medida (as filler), sinergia, apalancar,
  transformador, holístico, de clase mundial, innovador (without saying what), robusto, potente,
  inigualable, en el corazón de, sumérgete, descubre el poder de, ecosistema/viaje/panorama (as metaphors).
- **Stock phrases:** "En el mundo acelerado de hoy", "Descubre el poder de", "El futuro de X ya está
  aquí", "Di adiós a", "Ya seas A o B", "Únete a miles de", "Imagina un mundo donde", "¿Listo para
  transformar…?", "No busques más", "X hecho simple", "a un clic de distancia", "No es solo X, es Y".
- **Leftovers:** "¡Claro!", "Espero que esto ayude", "[Nombre de la empresa]".
- **Shapes:** a trailing gerund clause (", asegurando una experiencia fluida"), question-and-answer
  ("¿El resultado? Tres horas menos.").

## 6. How to use this list

A pattern is not "softened": the element is rewritten. In apps (Operate), familiarity is a virtue: a
well-made standard pattern is not slop. The product slop test: does an expert user in the field
trust it immediately, or do they stop at every "odd" component?
