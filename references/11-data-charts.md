# 11 · Data and charts

Merged sources: Pro Max (§10, 37 chart and map rules; the `chart` domain with 25 types),
Recharts (accessibility layer, responsive container), Emil (Liveline for real time, NumberFlow
for figures), Taste (sparklines as filler = slop). If the user has the `dataviz` skill, use it
as well for the palette and color validation.

## 1. Choosing the chart

`python engine/scripts/search.py "<what you show>" --domain chart` — trend → line · comparison →
bars · proportion (≤5 categories) → donut/stacked bars · distribution → histogram/box · relationship →
scatter · real time → Liveline/canvas. More than 5 categories: bars, not a pie.

## 2. Rules

- Legend visible and close by; or direct labels when there are few series.
- Axes with a unit and a readable scale; ticks that do not pile up (automatic skipping on mobile).
- Tooltip with the exact value, reachable by keyboard (not hover only); on touch, on tap.
- Color is never the only code: shape, pattern, label. Color-blind-safe palettes, no red/green pairs on their own.
- Lines/bars ≥3:1 against the background; data text ≥4.5:1; faint grid.
- States: loading (a skeleton with the chart's shape), empty ("No data yet" + an action), error (with retry).
- Accessible: a text summary of the finding + an alternative table; focusable elements.
- Locale formatting of numbers, dates and currency (`Intl.NumberFormat`, `Intl.DateTimeFormat`); `tabular-nums`.
- More than ~1000 points: aggregate/sample and allow drill-down.
- Entrance animation optional and respecting reduced motion; the data is readable from the first frame.
- Responsive: fewer ticks, horizontal bars on mobile, simplify.

## 3. Recharts

```tsx
<ResponsiveContainer width="100%" height={280}>
  <LineChart data={data} accessibilityLayer /* on by default in v3: keyboard navigation */>
    <CartesianGrid vertical={false} strokeOpacity={0.15} />
    <XAxis dataKey="month" tickLine={false} interval="preserveStartEnd" />
    <YAxis tickFormatter={(v) => new Intl.NumberFormat(locale, { notation: 'compact' }).format(v)} />
    <Tooltip />
    <Line type="monotone" dataKey="total" strokeWidth={2} dot={false} isAnimationActive={!reducedMotion} />
  </LineChart>
</ResponsiveContainer>
```

Give the container an explicit height (or `aspect-ratio`): with a height of 0 the chart is not drawn.
In shadcn, `ChartContainer` wraps Recharts with color tokens (`--chart-1…5`).

## 4. Figures and KPIs

KPI cards: label (13–14px), value (24–32px, `tabular-nums`), change with a sign + icon +
color (not color alone), an explicit period. A figure must not be larger than its
section's heading. Animate counters only if the value changes live (NumberFlow / number-ticker), never on every load.
