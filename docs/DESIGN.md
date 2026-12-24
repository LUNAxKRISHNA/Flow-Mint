# Design

How FlowMint looks and behaves, so new screens and modules match the existing ones. It describes styles already in the code, mostly in [`src/index.css`](../src/index.css) and [`tailwind.config.js`](../tailwind.config.js). Parts that are not built yet are marked **Planned**. For what the product should do, see the [product requirements](PRD.md).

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
| Green ink | `primary-ink`, a very dark green | Selection borders and icons on light backgrounds |
| Text on accent | `#000000`, `primary-foreground` | Always black, never white |
| Ink | `#1a1a1a`, `foreground` | Text and icons |
| Page | `hsl(0 0% 97%)`, `background` | App background |
| Paper | `#f5f5f3` | Navbar and docs page |
| Canvas | `#f0f0ee` | Area behind the document in the editor |
| Card | `#ffffff`, `card` | Panels, dialogs, inspector |
| Machine | `rgba(10,10,10,0.95)` | Dark overlays; the footer uses it solid, `#0a0a0a` |
| Error | Red, `destructive` | Failures only |

Use the theme names (`bg-primary`, `text-foreground/65`), or `hsl(var(--primary) / 0.2)` in inline styles. Hex values belong only in `index.css`, in the drawing code, and in SVG logos.

Quieter text is ink at lower opacity, not a new grey: 65% or more for text people need to read, and 40% only for decoration. Green tints work the same way: 3 to 10% for fills, 20 to 40% for borders.

### Contrast

Neon green suits fills and dark surfaces, not text on light ones:

| Pair | Ratio | Text needs 4.5 |
| --- | --- | --- |
| Black on green | 15.5 | Pass |
| Green on the dark panel | 14.6 | Pass |
| White at 50% on the dark panel | 5.3 | Pass |
| Ink on paper | 15.9 | Pass |
| Ink at 65% on paper | 5.2 | Pass |
| Ink at 60% on paper | 4.4 | **Just fails** |
| Ink at 40% on paper | 2.5 | **Fail** |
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
- **Dangerous button:** `destructive`, and only inside the dialog that confirms the action.
- **Fields:** 32 px tall in the inspector, with a small label above.
- **Errors:** a red-tinted box with an `AlertCircle` icon, a plain sentence, and `role="alert"`. Say what happened and what to do next.
- **Warnings:** an amber box with a `TriangleAlert` icon, for problems that do not stop the user.
- **Progress:** show a real count, such as 5 / 12.
- **Dialogs:** a question or short task, with **Cancel** beside the main action. Never use the browser's own `alert()` or `confirm()`, which freeze the page.

### Screen states

Design these along with the normal state:

| State | What to show |
| --- | --- |
| Empty | What belongs here, and the button that adds it |
| Loading | Nothing for the first moment, then a real count if there is one |
| Problem | What went wrong, what is safe, and what to do next |
| Done | What was made and where it went |

Never show invented numbers, scores, or checks in a working screen. They look like facts.

## Page layouts

| Page | Layout |
| --- | --- |
| Landing | Full-width sections, alternating light and dark |
| List, such as projects | `§` label, two-line heading, one main button, then cards in 1, 2, or 3 columns |
| Workspace, such as the editor | Fills the window and does not scroll. Header, tools on the left, document in the middle, inspector on the right |
| Simple tool (**Planned**) | One column: upload, options, preview, export |

### Tools dashboard (Planned)

- Follows the list layout: heading, recent projects, then all tools. Once 5 tools are live, search and category filters sit above the tools. The [product requirements](PRD.md#tools-dashboard) describe each part.
- A **tool card** has the module number, name, one plain sentence, and its category. The whole card is the link.
- A tool that is not ready is faded and labelled **Coming soon**. It is not a link.
- Recent projects use the same card as the project list, plus the name of their tool.

## Accessibility

- Everything works with a keyboard, in reading order, with a visible focus ring.
- `index.css` sets one focus style for everything: a dark line with a green one around it, so that one of them shows on any background. Do not add `outline-none`.
- Icon-only buttons have an `aria-label`.
- Colour is never the only sign. Add a word or an icon.
- Touch targets are at least 40 px.
- Loops and large movements stop when reduced motion is on. `index.css` stops CSS animations and `MotionConfig` in `App.jsx` stops movement. A `framer-motion` loop, or one that animates `top` or `left`, needs `useReducedMotion` as well.

## Wording

The system voice is part of the style: `SYSTEM READY`, `MODULE 01`, `§ 01 — NEW PROJECT`. Keep it to **labels and decoration**.

Anything people act on is in plain language: instructions, errors, warnings, and settings.

| Instead of | Write |
| --- | --- |
| `SYSTEM_OVERLOAD: Detected 140 records` | This file has 140 rows. The limit is 100. |
| `INGESTION FAULT` | This PDF is password-protected. Remove the password and try again. |

## Adding a module

Each module gets a number and a `Flow` name (`01`, FlowGen), one card on the landing page and the dashboard, and the same page shell: navbar, grid background, `§` label, two-line heading. Keep the green accent; modules do not get their own colour.

## Known gaps

- Green display words, faded step numbers, and edge markers are below the contrast for text. They are decoration, or large words next to readable ones.
- The picture of the editor on the landing page is a drawing, so it needs updating by hand when the editor changes.
