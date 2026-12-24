import { polygon } from "./path"
import { traceOutline } from "./trace"

const TEXT_SIZE = 160 // px, large enough for a sharp outline
const PADDING = 8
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
  const commands = traceOutline((x, y) => data[(y * width + x) * 4 + 3], width, height).flatMap((loop) =>
    polygon(loop.map(([x, y]) => [(x + 0.5 - left) / TEXT_SIZE, (y + 0.5 - ascent) / TEXT_SIZE]))
  )
  // The middle of capital letters, so that every caption sits at the same height
  const outline = { commands, width: Math.max(metrics.width / TEXT_SIZE, 0.01), middle: -0.35 }
  if (cache.size >= MOST_CACHED) cache.delete(cache.keys().next().value)
  cache.set(key, outline)
  return outline
}
