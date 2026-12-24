import { transform } from "@/shared/qr/path"

/** `markSize` is in percent of the largest that fits, and `markAngle` in degrees, up to the right. */
export const DEFAULT_MARK = {
  mark: "none", markText: "CONFIDENTIAL", markColor: "#808080", markImage: null,
  markSize: 70, markAngle: 45, markOpacity: 25, markPlace: "middle",
}

/**
 * What changes when the user chooses another task. Adding a watermark starts with one, and leaving
 * again without changing it takes it away.
 */
export function chooseTask(settings, make) {
  if (make === "watermark") return { make, mark: settings.mark === "none" ? "text" : settings.mark }
  const isUntouched = Object.entries(DEFAULT_MARK).every(([key, value]) => settings[key] === (key === "mark" ? "text" : value))
  return { make, mark: settings.make === "watermark" && isUntouched ? "none" : settings.mark }
}

const UNITS = 100 // per text size, so that rounded coordinates are fine enough
const EDGE = 0.04 // of the shorter side, kept free around the watermark

/**
 * What to draw, from the settings. Null if there is nothing to see.
 * @param {typeof DEFAULT_MARK} settings
 * @param {(text: string) => { commands: Array }} outline
 * @returns {Object | null} Shapes as `commands` with a `color`, or an `image`. Both fill a box of
 *   `w` by `h`, counted from the top left.
 */
export function readMark(settings, outline) {
  const { mark, markText, markImage, markColor, markSize: size, markAngle: angle, markOpacity: opacity, markPlace: place } = settings
  const look = { size, angle, opacity: opacity / 100, place }
  if (mark === "image") return markImage && { ...look, image: markImage, w: markImage.w, h: markImage.h }
  if (mark !== "text" || !markText.trim()) return null

  const { commands } = outline(markText.trim())
  if (!commands.length) return null
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const [, ...values] of commands) {
    for (let i = 0; i < values.length; i += 2) {
      left = Math.min(left, values[i])
      right = Math.max(right, values[i])
      top = Math.min(top, values[i + 1])
      bottom = Math.max(bottom, values[i + 1])
    }
  }
  return {
    ...look,
    color: markColor,
    commands: transform(commands, UNITS, -left * UNITS, -top * UNITS),
    w: Math.max(1, (right - left) * UNITS),
    h: Math.max(1, (bottom - top) * UNITS),
  }
}

/**
 * Where a watermark goes on a page of `w` by `h`. The preview and the export both use this.
 * @returns {{ x: number, y: number, scale: number }} Its middle, counted from the top left of the page
 */
export function placeMark({ w, h, size, angle, place }, page) {
  const turn = (angle * Math.PI) / 180
  const [sin, cos] = [Math.abs(Math.sin(turn)), Math.abs(Math.cos(turn))]
  const [turnedW, turnedH] = [w * cos + h * sin, w * sin + h * cos]
  const edge = Math.min(page.w, page.h) * EDGE
  const scale = (size / 100) * Math.min((page.w - 2 * edge) / turnedW, (page.h - 2 * edge) / turnedH)
  const half = (turnedH * scale) / 2
  const y = { top: edge + half, middle: page.h / 2, bottom: page.h - edge - half }[place]
  return { x: page.w / 2, y, scale }
}
