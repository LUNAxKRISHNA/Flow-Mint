import { makeCode } from "./code"
import { logoBox } from "./design"
import { outlineCells, polygon, rect, roundedSquare, transform } from "./path"

const CORNER_RADIUS = { square: 0, rounded: 0.3, round: 0.5 } // part of the side
const CAPTION_HEIGHT = 1.6 // of the text size

/** One of the three large corner marks: a ring of 7 squares around a block of 3. */
function cornerMark(x, y, shape) {
  const radius = CORNER_RADIUS[shape]
  return [
    ...roundedSquare(x, y, 7, 7 * radius),
    ...roundedSquare(x + 1, y + 1, 5, 5 * radius),
    ...roundedSquare(x + 2, y + 2, 3, 3 * radius),
  ]
}

const circle = (x, y) => polygon([[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], 0.5)

/**
 * Turn text and a design into shapes, in px.
 *
 * @param {string} text
 * @param {Object} design - See `DEFAULT_DESIGN`.
 * @param {Object} [options]
 * @param {string} [options.caption]   - Text below the code, by default the one in the design.
 * @param {boolean} [options.hasCaption] - Keeps the space even if this caption is empty, so that a batch has one size.
 * @param {Function} [options.outlineText] - (text, font) → { commands, width, middle }, for a text size of 1.
 * @returns {{ width: number, height: number, background: string | null, shapes: { commands: Array, color: string }[],
 *   logo: { src: string, x: number, y: number, w: number, h: number } | null, size: number }}
 *   `size` is the number of squares along one side. Shapes use the even-odd rule.
 * @throws {ContentError} when the text is too long
 */
export function drawCode(text, design, { caption = design.caption, hasCaption = Boolean(caption), outlineText } = {}) {
  const { size, isDark } = makeCode(text, design.level, Boolean(design.logo))
  const { width, margin } = design
  const unit = width / (size + 2 * margin)
  const box = logoBox(design, size)

  const isCorner = (x, y) => (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7)
  const isUnderLogo = (x, y) =>
    box !== null &&
    x + 1 > box.x - box.space && x < box.x + box.w + box.space &&
    y + 1 > box.y - box.space && y < box.y + box.h + box.space
  const isFilled = (x, y) => isDark(x, y) && !isCorner(x, y) && !isUnderLogo(x, y)

  let dots = []
  if (design.dots === "round") {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (isFilled(x, y)) dots.push(...circle(x, y))
  } else {
    dots = outlineCells(isFilled, size, design.dots === "rounded" ? 0.5 : 0)
  }
  const corners = [[0, 0], [size - 7, 0], [0, size - 7]].flatMap(([x, y]) => cornerMark(x, y, design.corners))
  const place = (commands) => transform(commands, unit, margin * unit, margin * unit)

  const shapes = [
    { commands: place(dots), color: design.color },
    { commands: place(corners), color: design.cornerColor ?? design.color },
  ]

  const textSize = (width * design.captionSize) / 100
  if (caption && outlineText) {
    const outline = outlineText(caption, design.captionFont)
    const scale = Math.min(textSize, (width * 0.92) / outline.width) // long captions shrink to fit
    shapes.push({
      commands: transform(outline.commands, scale, (width - outline.width * scale) / 2, width + textSize * 0.55 - outline.middle * scale),
      color: design.captionColor,
    })
  }

  return {
    width,
    height: Math.round(width + (hasCaption ? textSize * CAPTION_HEIGHT : 0)),
    background: design.background,
    shapes,
    logo: box && {
      src: design.logo.src,
      x: (margin + box.x) * unit, y: (margin + box.y) * unit, w: box.w * unit, h: box.h * unit,
    },
    size,
  }
}

/** The background of a drawing as a shape. */
export const backgroundShape = ({ width, height, background }) => ({ commands: rect(0, 0, width, height), color: background })
