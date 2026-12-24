import { polygon } from "./path"
import { traceOutline } from "./trace"

const TEXT_SIZE = 160 // px, large enough for a sharp outline
const WIDEST = 15000 // px; longer lines are drawn smaller
const PADDING = TEXT_SIZE // browsers can measure some scripts too small
const MOST_CACHED = 100

const cache = new Map()
const BOLD = { weight: 700, isItalic: false }
const fontOf = (font, { weight, isItalic }, size = TEXT_SIZE) => `${isItalic ? "italic " : ""}${weight} ${size}px "${font}", "Space Grotesk", sans-serif`

/** Whether a text can be outlined without loading its font first. */
export const isCaptionFontReady = (font, text, style = BOLD) => document.fonts.check(fontOf(font, style), text || " ")

/** Load the font before outlining. Resolves even if it cannot be loaded. */
export async function loadCaptionFont(font, text, style = BOLD) {
  await document.fonts.load(fontOf(font, style), text || " ").catch(() => {})
  cache.clear() // drop outlines made with the fallback font
}

let ruler = null

/** Width of a line for a text size of 1, with the space around its letters. */
export function measureText(text, font, style = BOLD) {
  ruler ??= document.createElement("canvas").getContext("2d")
  ruler.font = fontOf(font, style)
  return ruler.measureText(text).width / TEXT_SIZE
}

/**
 * Text as shapes, so that files look the same on devices without the font. They start at 0, and
 * `left` is how far they were from the start of the line.
 * @returns {{ commands: Array, width: number, left: number, middle: number }} for a text size of 1
 */
export function outlineText(text, font, style = BOLD) {
  const key = `${font}\n${style.weight} ${style.isItalic}\n${text}`
  if (cache.has(key)) return cache.get(key)

  const canvas = document.createElement("canvas")
  let ctx = canvas.getContext("2d", { willReadFrequently: true })
  const size = Math.min(TEXT_SIZE, WIDEST / Math.max(measureText(text, font, style), 0.01))
  ctx.font = fontOf(font, style, size)
  const metrics = ctx.measureText(text)
  const left = Math.ceil(metrics.actualBoundingBoxLeft) + PADDING
  const ascent = Math.ceil(metrics.actualBoundingBoxAscent) + PADDING
  canvas.width = Math.min(16000, left + Math.ceil(metrics.actualBoundingBoxRight) + PADDING)
  canvas.height = ascent + Math.ceil(metrics.actualBoundingBoxDescent) + PADDING
  ctx = canvas.getContext("2d", { willReadFrequently: true })
  ctx.font = fontOf(font, style, size)
  ctx.fillText(text, left, ascent)

  const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const isInside = (x, y) => x > 0 && y > 0 && x < width - 1 && y < height - 1
  const loops = traceOutline((x, y) => (isInside(x, y) ? data[(y * width + x) * 4 + 3] : 0), width, height)

  // Place it by what was drawn, because the measured width is not reliable either
  let [start, end] = [Infinity, -Infinity]
  for (const loop of loops) {
    for (const [x] of loop) {
      start = Math.min(start, x)
      end = Math.max(end, x)
    }
  }
  const outline = {
    commands: loops.flatMap((loop) => polygon(loop.map(([x, y]) => [(x - start) / size, (y + 0.5 - ascent) / size]))),
    width: Math.max((end - start) / size, 0.01), // the least is for text without anything to see
    left: loops.length ? (start + 0.5 - left) / size : 0,
    middle: -0.35, // of capital letters, so that every caption sits at the same height
  }
  if (cache.size >= MOST_CACHED) cache.delete(cache.keys().next().value)
  cache.set(key, outline)
  return outline
}
