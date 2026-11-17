---
name: LoftBuild.os
description: The operating picture for a UK loft conversion firm — obsidian instrument panels, one worklight of signal blue, and the clock always visible.
colors:
  signal-blue: "#4f75ff"
  signal-blue-soft: "#7b96ff"
  signal-blue-deep: "#3357d9"
  obsidian: "#090a0f"
  graphite-panel: "#11141d"
  graphite-raised: "#171b27"
  graphite-hover: "#1b2130"
  ink-muted: "#151926"
  slate-ash: "#94a3b8"
  paper: "#ffffff"
  hot-signal: "#10b981"
  warm-signal: "#f59e0b"
  cool-signal: "#64748b"
  cold-signal: "#475569"
  alarm-rose: "#f43f5e"
  hairline: "rgba(255, 255, 255, 0.09)"
  hairline-strong: "rgba(255, 255, 255, 0.16)"
typography:
  display:
    fontFamily: "Inter var, Inter, Segoe UI Variable, Segoe UI, ui-sans-serif, system-ui, -apple-system, Helvetica Neue, Arial, sans-serif"
    fontSize: "3rem"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Inter var, Inter, Segoe UI Variable, Segoe UI, ui-sans-serif, system-ui, -apple-system, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  metric:
    fontFamily: "Inter var, Inter, Segoe UI Variable, Segoe UI, ui-sans-serif, system-ui, -apple-system, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.03em"
    fontFeature: "tnum 1, cv02 1, cv03 1, cv04 1, ss01 1"
  body:
    fontFamily: "Inter var, Inter, Segoe UI Variable, Segoe UI, ui-sans-serif, system-ui, -apple-system, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.6
  caption:
    fontFamily: "Inter var, Inter, Segoe UI Variable, Segoe UI, ui-sans-serif, system-ui, -apple-system, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Inter var, Inter, Segoe UI Variable, Segoe UI, ui-sans-serif, system-ui, -apple-system, Helvetica Neue, Arial, sans-serif"
    fontSize: "0.625rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.12em"
  mono:
    fontFamily: "JetBrains Mono, Cascadia Code, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.6875rem"
    fontWeight: 400
rounded:
  xs: "0.35rem"
  sm: "0.5rem"
  md: "0.7rem"
  lg: "0.9rem"
  xl: "1.15rem"
  2xl: "1.5rem"
  full: "999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "20px"
  "6": "24px"
  "8": "32px"
  "10": "40px"
  "12": "48px"
components:
  button-primary:
    backgroundColor: "{colors.signal-blue}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "36px"
    typography: "{typography.body}"
  button-primary-hover:
    backgroundColor: "{colors.signal-blue-soft}"
  button-primary-active:
    backgroundColor: "{colors.signal-blue-deep}"
  button-secondary:
    backgroundColor: "{colors.graphite-raised}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "36px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.slate-ash}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "36px"
  card:
    backgroundColor: "{colors.graphite-panel}"
    textColor: "{colors.paper}"
    rounded: "{rounded.xl}"
    padding: "20px"
  metric-card:
    backgroundColor: "{colors.graphite-panel}"
    textColor: "{colors.paper}"
    rounded: "{rounded.xl}"
    padding: "16px"
  input:
    backgroundColor: "{colors.obsidian}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "36px"
  chip-signal:
    backgroundColor: "{colors.graphite-raised}"
    textColor: "{colors.slate-ash}"
    rounded: "{rounded.full}"
    padding: "2px 8px"
    typography: "{typography.label}"
---

# Design System: LoftBuild.os

## Overview

**Creative North Star: "The Control Room"**

This is an instrument surface, not a website that happens to be dark. The owner-operator opens it at
9pm, after a day on site, to answer three questions: who is hot, who is waiting, and what did the ads
cost me. Every panel exists to answer one of those, and the clock that starts when an enquiry lands is
the organising structure behind all of them.

The room is obsidian, and it is nearly empty of colour. One cool worklight — signal blue — marks the
thing to act on, and it appears on a small fraction of any screen; its rarity is what makes it read as
an instruction rather than a decoration. Warmth grades are the only other colour allowed, and they are
functional: they classify a lead, they never style a section. Depth is glass: translucent graphite
panels with a hairline top edge, floating over a faint two-source ambient wash so the near-black never
reads as a void.

Density is deliberate and unequal. Overview surfaces breathe; queues, tables and pipeline boards pack
tight, because that is where the operator is scanning rather than deciding. Typography is one system
stack throughout, disciplined by tabular numerals on every number that can change and by a whisper-quiet
uppercase label that separates data from its meaning.

**Key Characteristics:**

- Obsidian ground with a single electric-blue worklight, held under 10% of any screen.
- Glass panels: translucent graphite, hairline border, blurred backdrop, hairline top-light.
- Signal colour reserved for action and state; warmth colour reserved for grading leads.
- Inter-only type, tight display tracking, tabular numerals on every metric.
- Two densities: relaxed overview, packed operational queues.
- Precise, machined controls (6–11px radii) against generously rounded panels (18px).

## Colors

A near-black instrument palette carrying one electric accent and a four-step warmth scale; colour is
information, never atmosphere.

### Primary

- **Signal Blue** (#4f75ff): the worklight. Primary buttons, active nav item, the qualified pipeline
  column, live-status dots, focus rings, and the eyebrow label above a page title. It is the only colour
  permitted to mean "this is the thing to act on".
- **Signal Blue Soft** (#7b96ff): hover state for primary, and the readable tint for blue text on dark
  (variable names, links, metric hints). Chosen because Signal Blue itself is too dark for 11px text.
- **Signal Blue Deep** (#3357d9): pressed state and the deep end of gradient fills.

### Secondary

- **Hot Signal** (#10b981): a lead scored hot, and healthy gateway connection.
- **Warm Signal** (#f59e0b): a lead scored warm, and cautionary but non-blocking state.
- **Cool Signal** (#64748b): a lead scored cool — deliberately desaturated so it recedes.
- **Cold Signal** (#475569): a lead scored cold, the quietest step in the scale.
- **Alarm Rose** (#f43f5e): destructive actions and failed delivery. Never used for emphasis.

### Neutral

- **Obsidian** (#090a0f): the app ground behind every surface.
- **Graphite Panel** (#11141d): cards, sidebar, popovers — the default panel.
- **Graphite Raised** (#171b27): secondary buttons, inset toolbars.
- **Graphite Hover** (#1b2130): hovered rows, hovered panels.
- **Ink Muted** (#151926): the recessed fill behind inputs and code blocks.
- **Slate Ash** (#94a3b8): body copy and metadata; the workhorse text colour.
- **Paper** (#ffffff): headings and primary values only — white is earned, not default.
- **Hairline** / **Hairline Strong** (rgba white 9% / 16%): every border in the system. There is no
  grey border colour; borders are always a light film over the surface beneath.

### Named Rules

**The One Worklight Rule.** Signal Blue appears on at most 10% of any screen, and only where the user
can act or where the system is live. When a screen needs more emphasis, add hierarchy, weight or space —
not more blue.

**The Signal-Only Colour Rule.** The four warmth steps exist to grade a lead's urgency in the backend's
own vocabulary. They never decorate a card, a heading or a chart series that is not a lead grade.

## Typography

**Display Font:** Inter (Inter var → Segoe UI Variable → system-ui)
**Body Font:** Inter (same stack)
**Label/Mono Font:** JetBrains Mono for ids, codes and phone numbers only; labels use Inter.

**Character:** One family, tightened for display and loosened for body, with numerals treated as
instruments rather than text. There is no second typeface: the identity lives in spacing, tracking and
weight, not in a font choice. This also keeps the app free of any network font request.

### Hierarchy

- **Display** (600, 3rem / 48px, line-height 1.05, tracking -0.035em): sign-in headline only. The
  product has no marketing pages, so display type is a single deliberate exception.
- **Title** (600, 1.375rem / 22px, line-height 1.2, tracking -0.02em): page titles in the shell header.
  Steps down to 20px below 640px.
- **Metric** (600, 1.5rem / 24px, line-height 1.1, tracking -0.03em, tabular): every KPI value, money
  total and count. Never set a metric in the body face without tabular numerals.
- **Body** (400, 0.875rem / 14px, line-height 1.6): form values, table cells, panel copy. Long prose
  caps at 65ch.
- **Caption** (400, 0.8125rem / 13px, line-height 1.55): page descriptions, hints under a metric,
  helper text.
- **Label** (600, 0.625rem / 10px, tracking 0.12em, uppercase): eyebrows, table column headers, metric
  names. Structure, never sentences.

### Named Rules

**The Tabular Rule.** If a number can change while the user watches — spend, count, score, minutes
waited — it is set tabular. Jittering digits destroy trust in a live dashboard faster than any colour
mistake.

**The Label Whisper Rule.** Uppercase 10px labels carry structure and recede; they are never used for a
sentence, a paragraph or a call to action, and never exceed three words.

## Layout

A fixed left rail against a fluid content column, with content capped at 1500px so ultrawide screens do
not stretch tables into unreadable ribbons.

- **Shell:** sidebar 264px expanded / 76px collapsed, sticky and full-height; top bar 64px; main column
  padded 16px → 24px → 32px as width increases.
- **Grid:** card grids run 1 → 2 → 3 → 4 columns; the command centre's KPI row is 2×2 below 1024px and
  4×1 above it. Pipeline boards scroll horizontally rather than compressing columns.
- **Spacing rhythm:** 4px base; panels pad 16–20px, sections separate by 24–32px, page blocks by 24px.
  Inside a card the order is always label → value → hint, with 8px between value and hint.
- **Responsive:** the sidebar becomes an off-canvas sheet below 1024px. Tables swap to stacked rows or
  a Kanban board on phones; nothing that requires horizontal scrolling is allowed to hide a primary
  action. Breakpoints are Tailwind's defaults (640 / 768 / 1024 / 1280 / 1536).
- **Scanning order:** within a page, the actionable queue comes before the analytics. An operator should
  reach "who do I call next" without scrolling past charts.

## Elevation & Depth

Layered glass over a lit ground. Depth is conveyed by translucency plus a hairline rather than by a
shadow ramp, and every panel sits on a fixed two-source ambient wash — a cool signal-blue radial from
the top-left and a faint warm counter-light bottom-right — so obsidian never flattens into black. The
only true shadow is the pop shadow on overlays, which exists to separate a floating layer from the page.

### Shadow Vocabulary

- **Card** (`--shadow-card: inset 0 1px 0 rgba(255,255,255,.04), 0 18px 48px -32px rgba(0,0,0,.9)`): at
  rest under cards and metric panels.
- **Pop** (`--shadow-pop: 0 24px 80px -20px rgba(0,0,0,.75), 0 0 0 1px rgba(255,255,255,.06)`): dialogs,
  dropdowns, sheets.
- **Glow** (`--shadow-glow: 0 0 0 1px rgba(79,117,255,.28), 0 24px 70px -28px rgba(79,117,255,.5)`):
  reserved for the single active/primary element in a region.
- **Primary button** (`0 12px 34px -16px rgba(79,117,255,.95)`): the only button that carries a shadow.

### Named Rules

**The Glass Has a Top Edge Rule.** A blurred panel without a hairline top-light reads as a smudge. Every
glass surface carries the 1px top highlight; if blur is unavailable, fall back to an opaque graphite
panel rather than a half-blurred one.

**The One Glow Rule.** Glow marks exactly one element per region. Two glows on one screen means neither
reads as primary.

## Shapes

Precise and restrained. Controls sit at small radii (6–11px), panels at 18px, pills and chips fully
rounded. The step between control radius and panel radius is the system's main geometric signature:
controls look machined, panels look like panes of glass. Borders are always 1px hairlines at 6–16% white
— never a coloured border except at 20–30% tint of a semantic colour. Nothing is clipped or masked
except the brand gradient text and the radial fade on the sign-in grid overlay.

## Components

### Buttons

- **Shape:** 11px radius at default size (0.7rem), 14px at large. Height 32 / 36 / 44px.
- **Primary:** Signal Blue fill, white text, 14px medium, horizontal padding 16px, plus the single
  blue button shadow. Hover lifts to Signal Blue Soft, active drops to Signal Blue Deep.
- **Hover / Focus:** 150ms colour transition; focus is a 2px ring at Signal Blue 45% with a 2px offset in
  the page background, never a removed outline.
- **Secondary / Ghost / Soft:** secondary is a Graphite Raised fill with a 10% hairline; ghost is
  transparent with Slate Ash text that lifts to white on hover; soft is a 12% blue tint for inline
  secondary actions inside a panel.

### Chips

- **Style:** fully rounded, 11px medium, 2px/8px padding, 1px border at 8–30% tint of the semantic
  colour plus a 4–14% fill of the same colour. This is how warmth, stage and delivery status are shown.
- **State:** warmth chips read hot → warm → cool → cold as a deliberate desaturation, so a cold lead is
  quiet at a glance without being hidden.

### Cards / Containers

- **Corner Style:** 18px (1.15rem).
- **Background:** Graphite Panel at 60–70% opacity with `backdrop-filter: blur(12–18px) saturate(140%)`
  and the hairline top-light gradient.
- **Shadow Strategy:** the card shadow from Elevation & Depth, never a hard drop shadow.
- **Border:** 1px hairline at 8%.
- **Internal Padding:** 20px for content cards, 16px for metric cards; headers and footers use the same
  horizontal padding so text edges align down the card.

### Inputs / Fields

- **Style:** 11px radius, 1px hairline-strong border, recessed Ink Muted fill at 25% black, 36px tall,
  14px text, Slate Ash placeholder at 60%.
- **Focus:** border shifts to Signal Blue at 55%, background deepens, plus a 2px 20% blue ring — the
  field brightens rather than glowing.
- **Error / Disabled:** invalid sets an Alarm Rose border and a 15% rose ring, driven by `aria-invalid`
  so the state is real and not a paint. Disabled drops to 50% opacity and blocks pointers.

### Navigation

Sticky rail on Graphite Panel at 70% obsidian tint. Items are 36px rows, 13px medium, Slate Ash at rest,
white on hover with a 5% white fill. The active item takes a Signal Blue tint plus a 1px blue border and
a left-edge indicator; icon-only mode (76px rail) relies on tooltips for every label. A live gateway
status dot sits above the user block, and the collapse control sits in the rail header.

### Metric Panel (signature)

The product's most repeated component: a 10px uppercase label in Slate Ash, a 24px tabular value in
white, then an 11px hint. An optional 28px tinted icon tile sits top-right and takes its tone from the
metric's meaning (blue = neutral performance, emerald = good, amber = attention, slate = inert). The
panel is 60%-opacity graphite with no accent border at rest; only the hint tells the operator whether the
number is good. Never colour the number itself — the tile and the hint carry verdict, the value stays
legible.

## Do's and Don'ts

### Do:

- **Do** hold Signal Blue under 10% of a screen and reserve it for actions, live state and the active
  nav item.
- **Do** set every changing number in tabular figures at the metric scale.
- **Do** carry the 1px top-light on every glass panel, and the full hairline border with it.
- **Do** state a missing capability in plain words (the lead drawer and billing screens already do) rather
  than rendering a disabled control with no explanation.
- **Do** keep two densities: relaxed overview panels, packed queues and tables.
- **Do** use warm/cool/cold desaturation to make a cold lead recede without hiding it.

### Don't:

- **Don't** drift toward generic dark SaaS: violet-to-blue gradient heroes, glow on every card, and
  hierarchy carried by colour instead of size and space.
- **Don't** use gradients on text outside the single sign-in headline treatment.
- **Don't** animate anything that is not a state change; no looping decoration, no shimmer outside a
  loading skeleton.
- **Don't** introduce a second typeface or a display serif; the system is deliberately single-family.
- **Don't** put a coloured border on a card to signal status — status belongs in a chip or the metric hint.
- **Don't** fabricate proof in the interface: no testimonial, logo wall, benchmark or "trusted by" strip
  exists in this product, and none may be invented.
