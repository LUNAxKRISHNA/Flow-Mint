import { polygon } from "./path"
import { traceOutline } from "./trace"

const TEXT_SIZE = 160 // px, large enough for a sharp outline
const PADDING = TEXT_SIZE // browsers can measure some scripts too small
const MOST_CACHED = 100

const cache = new Map()
const fontOf = (font) => `700 ${TEXT_SIZE}px "${font}", "Space Grotesk", sans-serif`

/** Load the font before outlining. Resolves even if it cannot be loaded. */
export async function loadCaptionFont(font, text) {
  await document.fonts.load(fontOf(font), text || " ").catch(() => {})
  cache.clear() // drop outlines made with the fallback font
}

/**
 * Text as shapes, so that files look the same on devices without the font.
 * @returns {{ commands: Array, width: number, middle: number }} for a text size of 1
 */
export function outlineText(text, font) {
  const key = `${font}\n${text}`
  if (cache.has(key)) return cache.get(key)

  const canvas = document.createElement("canvas")
  let ctx = canvas.getContext("2d", { willReadFrequently: true })
  ctx.font = fontOf(font)
  const metrics = ctx.measureText(text)
  const left = Math.ceil(metrics.actualBoundingBoxLeft) + PADDING
  const ascent = Math.ceil(metrics.actualBoundingBoxAscent) + PADDING
  canvas.width = Math.min(16000, left + Math.ceil(metrics.actualBoundingBoxRight) + PADDING)
  canvas.height = ascent + Math.ceil(metrics.actualBoundingBoxDescent) + PADDING
  ctx = canvas.getContext("2d", { willReadFrequently: true })
  ctx.font = fontOf(font)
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
    commands: loops.flatMap((loop) => polygon(loop.map(([x, y]) => [(x - start) / TEXT_SIZE, (y + 0.5 - ascent) / TEXT_SIZE]))),
    width: Math.max((end - start) / TEXT_SIZE, 0.01), // the least is for text without anything to see
    middle: -0.35, // of capital letters, so that every caption sits at the same height
  }
  if (cache.size >= MOST_CACHED) cache.delete(cache.keys().next().value)
  cache.set(key, outline)
  return outline
}
