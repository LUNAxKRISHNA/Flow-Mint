# Design

How FlowMint looks and behaves, so new screens and modules match the existing ones. Everything here describes styles already in the code, mostly in [`src/index.css`](../src/index.css) and [`tailwind.config.js`](../tailwind.config.js).

## Direction

FlowMint looks like a **technical drawing that is switched on**: a pale sheet of grid paper, near-black type, thin ruled lines, and one neon green for anything live.

- **Editorial scale.** Very large, tight headings next to very small, widely spaced labels, with little in between.
- **One accent.** Green means active, selected, or running. It is not decoration.
- **Drawn, not boxed.** Structure comes from hairlines, grids, and corner marks rather than heavy cards and shadows.
- **Light by default, dark for the machine.** Pages are light. Dark panels are for the engine at work, such as the export window and the editor preview on the landing page. The footer is dark too, closing every page.

## Colour

| Role | Value | Use |
| --- | --- | --- |
| Accent | `#39FF14`, `primary` | Primary buttons, selection, live status, key marks |
| Text on accent | `#000000`, `primary-foreground` | Always black, never white |
| Ink | `#1a1a1a`, `foreground` | Text and icons |
| Page | `hsl(0 0% 97%)`, `background` | App background |
| Paper | `#f5f5f3` | Navbar and docs page |
| Canvas | `#f0f0ee` | Area behind the document in the editor |
| Card | `#ffffff`, `card` | Panels, dialogs, inspector |
| Machine | `rgba(10,10,10,0.95)` | Dark overlays; the footer uses it solid, `#0a0a0a` |
| Error | Red, `destructive` | Failures only |

Prefer the theme names (`bg-primary`, `text-foreground/60`) over hex values. Much of the existing code uses the hex values directly.

Quieter text is ink at lower opacity, not a new grey: about 60% for body copy and 40% for labels. Green tints work the same way: 3 to 10% for fills, 20 to 40% for borders.

### Contrast

Neon green suits fills and dark surfaces, not text on light ones:

| Pair | Ratio | Text needs 4.5 |
| --- | --- | --- |
| Black on green | 15.5 | Pass |
| Green on the dark panel | 14.6 | Pass |
| Ink on paper | 15.9 | Pass |
| Green on paper | 1.2 | **Fail** |
| Green on white | 1.4 | **Fail** |

On light backgrounds, use green for marks and borders, and put any text people must read in ink. Large display words, such as the second line of a heading, are a stylistic exception.

## Typography

**Space Grotesk** is the interface font. The other families imported in `index.css` are for users' documents, not the interface.

| Style | How | Use |
| --- | --- | --- |
| Display | `.editorial-heading`, up to `md:text-8xl` or larger | Page and section titles |
| Heading | `font-bold tracking-tight`, 18 to 24 px | Cards and panels |
| Body | 14 px or `text-lg`, `leading-relaxed` | Explanations |
| Label | `.mono-label`, or `font-mono text-[10px] tracking-widest uppercase` | Buttons, metadata, section markers |

`.mono-label` uses Space Grotesk with wide spacing. `font-mono` uses the system monospace font, for values such as coordinates and `{{field}}` tokens.

Display headings usually break over two lines, with the second in green or faded ink:

```text
LOAD YOUR
BLUEPRINT.
```

## Layout and shape

- Base spacing is the **24 px grid**, drawn by `.system-grid`.
- Content is at most `max-w-7xl` or 1400 px wide, with 24 to 48 px side padding.
- The navbar is fixed and 64 px tall, so pages leave room at the top.
- Corners are square or barely rounded (`rounded-sm`). Full rounding is for status dots and small round controls. Dialogs and shadcn/ui components keep their defaults.
- Borders are 1 px. Shadows are rare: the document on the canvas, overlays, and a soft green glow on hover.

### On small screens

- The editor toolbar becomes a bottom bar, and the inspector becomes a bottom sheet.
- Card rows become horizontal, snapping scrollers.
- Edge markers and other decoration may be hidden. Actions may not.

## Signature elements

| Class | What it is | Use |
| --- | --- | --- |
| `.system-grid`, `.system-grid-fine`, `.system-grid-dark` | Faint green grid | Page and section backgrounds |
| `.hairline`, `.hairline-v` | Line that fades at both ends | Dividers |
| `.corner-marks` | Green ticks on two corners | The active or most important panel |
| `.sys-node` | Thin border, blur, green glow on hover | Module and workflow cards |
| `.status-pulse` | Blinking green dot | Something that is live |
| `.scan-line` | Line sweeping down | Loading or processing |

Use one or two per view. If every panel has corner marks, none of them stands out.

## Motion

- **Easing:** `[0.16, 1, 0.3, 1]`, a fast start with a long settle. Use it for anything that enters.
- **Duration:** 0.3 s for interface responses, 0.6 to 0.8 s for sections appearing on scroll.
- **Entrances:** fade and rise 16 to 32 px, once. Stagger lists by about 0.1 s.
- **Loops:** only for live status and work in progress. The light running through the footer logo is the one exception.
- **Landing page sections:** use the wrappers in `src/components/landing/ScrollReveal.jsx`.
- Never delay a control so that an animation can finish.

Import motion components as `import * as m from "framer-motion/m"`.

## Components

Start with [`src/components/ui`](../src/components/ui), which holds shadcn/ui components on Radix UI, and Lucide for icons.

- **Primary button:** green fill, black uppercase label. One per view.
- **Secondary button:** `outline` or `ghost`.
- **Fields:** 32 px tall in the inspector, with a small label above.
- **Errors:** a red-tinted box with an `AlertCircle` icon, a plain sentence, and `role="alert"`. Say what happened and what to do next.
- **Progress:** show a real count, such as 5 / 12.

## Wording

The system voice is part of the style: `SYSTEM READY`, `MODULE 01`, `§ 01 — TEMPLATE INGESTION`. Keep it to **labels and decoration**.

Anything people act on is in plain language: instructions, errors, warnings, and settings.

| Instead of | Write |
| --- | --- |
| `SYSTEM_OVERLOAD: Detected 140 records` | This file has 140 rows. The limit is 100. |
| `INGESTION FAULT` | This PDF is password-protected. Remove the password and try again. |

## Adding a module

Each module gets a number and a `Flow` name (`01`, FlowGen), one landing page card, and the same page shell: navbar, grid background, `§` label, two-line heading. Keep the green accent; modules do not get their own colour.

## Known gaps

Older code does not follow all of this yet:

- Some small labels are green on a light background and hard to read.
- Many labels are 7 to 9 px. Use at least 10 px for new ones, and 12 px for anything essential.
- Animations do not respect the reduced-motion setting.
- Some messages in the editor still use the system voice.
- Theme colours are often written as hex values.
