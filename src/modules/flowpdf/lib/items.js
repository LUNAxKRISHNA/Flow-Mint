import { seenSize } from "./sheet"

/**
 * Things that the user adds to a page: `kind` is "text", "image", or "signature". They are stored in
 * `page.items`, so they move, turn, and go away with their page.
 *
 * `x` and `y` lead from the middle of the page to the middle of the item, in pt, and `turn` is
 * clockwise. All three are for the page as its file shows it, before the user turned it.
 * A text has a `size` in pt and a `wrap` in text sizes; the others have an `image` and a width `w`.
 */
export const UNITS = 100 // of a drawing, per text size

export const DEFAULT_TEXT = { text: "Your text", font: "Inter", isBold: false, isItalic: false, align: "left", color: "#1a1a1a", size: 16 }
export const TEXT_SIZES = { min: 4, max: 200 } // pt
const IMAGE_WIDTHS = { min: 8, max: 3000 } // pt
const WIDEST = 0.9 // of the page, for text
const SIGNATURE_WIDTH = 150 // pt

const limit = (value, min, max) => Math.min(Math.max(value, min), max)
const wrapAt = (page, size) => (seenSize(page).w * WIDEST) / size

/** Turn a point clockwise around zero, by a multiple of 90 degrees. */
function turnPoint(x, y, degrees) {
  switch (((degrees % 360) + 360) % 360) {
    case 90: return [-y, x]
    case 180: return [-x, -y]
    case 270: return [y, -x]
    default: return [x, y]
  }
}

/**
 * Where an item goes on a page as people see it. The preview and every export use this.
 * @param {Object} item
 * @param {{ box: number[], rotation: number, turn: number }} page
 * @param {{ w: number, h: number }} drawing
 * @returns {Object} The middle as `x` and `y` from the top left, the `scale` of the drawing, the
 *   `angle` clockwise, and the size `w` by `h` before turning
 */
export function placeItem(item, page, drawing) {
  const seen = seenSize(page)
  const [x, y] = turnPoint(item.x, item.y, page.turn)
  const scale = item.kind === "text" ? item.size / UNITS : item.w / drawing.w
  return {
    id: item.id,
    drawing,
    // Photos can change to a smaller page, and nothing should get lost outside of it
    x: seen.w / 2 + limit(x, -seen.w / 2, seen.w / 2),
    y: seen.h / 2 + limit(y, -seen.h / 2, seen.h / 2),
    scale,
    angle: (item.turn + page.turn) % 360,
    w: drawing.w * scale,
    h: drawing.h * scale,
  }
}

/** The other way around: what to store for a middle at `x` and `y`, which stays on the page. */
export function unplace({ x, y }, page) {
  const seen = seenSize(page)
  const [storedX, storedY] = turnPoint(limit(x, 0, seen.w) - seen.w / 2, limit(y, 0, seen.h) - seen.h / 2, -page.turn)
  return { x: storedX, y: storedY }
}

/** A new item in the middle of a page, upright, and a little lower for each one that is there already. */
export function newItem(page, content) {
  const seen = seenSize(page)
  const step = ((page.items?.length ?? 0) % 8) * 14
  const item = { id: crypto.randomUUID(), turn: (360 - page.turn) % 360, ...unplace({ x: seen.w / 2 + step, y: seen.h / 2 + step }, page), ...content }
  if (item.kind === "text") return { ...DEFAULT_TEXT, wrap: wrapAt(page, DEFAULT_TEXT.size), ...item }
  const { w, h } = item.image
  const widest = item.kind === "signature" ? Math.min(SIGNATURE_WIDTH, seen.w / 2) : seen.w / 2
  return { ...item, w: Math.min(widest, ((seen.h / 2) * w) / h) }
}

/** A copy next to the original. */
export function copyItem(item, page) {
  const [x, y] = turnPoint(12, 12, -page.turn)
  return { ...item, id: crypto.randomUUID(), x: item.x + x, y: item.y + y }
}

/**
 * Change an item, and keep its top left corner where it is.
 * @param {(item: Object) => { w: number, h: number }} drawingOf
 */
export function changeItem(item, changes, page, drawingOf) {
  const next = { ...item, ...changes }
  if ("text" in changes) next.wrap = wrapAt(page, next.size) // resizing later keeps the same lines
  if ("turn" in changes) return next
  const [before, after] = [item, next].map((one) => placeItem(one, page, drawingOf(one)))
  const [x, y] = turnPoint((after.w - before.w) / 2, (after.h - before.h) / 2, item.turn)
  return { ...next, x: item.x + x, y: item.y + y }
}

/**
 * Drag a corner of a placed item by `dx` and `dy`. It keeps its shape, and the opposite corner stays.
 * @param {Object} item
 * @param {Object} placed - From `placeItem`
 * @param {[number, number]} corner - Such as [-1, 1] for the bottom left, as people see it
 * @returns {{ x: number, y: number, size?: number, w?: number }} `x` and `y` are the new middle on the page
 */
export function resizeItem(item, placed, [toX, toY], dx, dy) {
  const [w, h] = placed.angle % 180 ? [placed.h, placed.w] : [placed.w, placed.h]
  const [key, limits] = item.kind === "text" ? ["size", TEXT_SIZES] : ["w", IMAGE_WIDTHS]
  // Where the pointer is along the diagonal, so that long and flat texts do not jump
  const wanted = ((w + toX * dx) * w + (h + toY * dy) * h) / (w ** 2 + h ** 2)
  const value = limit(Math.round(item[key] * wanted * 10) / 10, limits.min, limits.max)
  const factor = value / item[key]
  return { [key]: value, x: placed.x + (toX * (factor - 1) * w) / 2, y: placed.y + (toY * (factor - 1) * h) / 2 }
}
