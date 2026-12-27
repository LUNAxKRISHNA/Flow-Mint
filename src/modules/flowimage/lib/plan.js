const MOST_SIDE = 16_000 // px, the most that browsers and WebP allow
const MOST_PIXELS = 64_000_000

export const NO_EDIT = { turn: 0, focus: { x: 0.5, y: 0.5 } }

/** Shapes to crop to, as [width, height]. */
export const SHAPES = {
  original: { label: "Original" },
  "1:1": { label: "1:1", ratio: 1 },
  "4:5": { label: "4:5", ratio: 4 / 5 },
  "3:4": { label: "3:4", ratio: 3 / 4 },
  "2:3": { label: "2:3", ratio: 2 / 3 },
  "9:16": { label: "9:16", ratio: 9 / 16 },
  "4:3": { label: "4:3", ratio: 4 / 3 },
  "3:2": { label: "3:2", ratio: 3 / 2 },
  "16:9": { label: "16:9", ratio: 16 / 9 },
}

/** Common sizes. `fit` keeps the whole image, and `fill` crops it to the exact size. */
export const PRESETS = {
  web: { label: "Website or email, 1600 px", resize: "fit", width: 1600, height: 1600 },
  hd: { label: "Full HD screen, 1920 × 1080", resize: "fit", width: 1920, height: 1080 },
  square: { label: "Instagram square, 1080 × 1080", resize: "fill", width: 1080, height: 1080 },
  portrait: { label: "Instagram portrait, 1080 × 1350", resize: "fill", width: 1080, height: 1350 },
  story: { label: "Story or status, 1080 × 1920", resize: "fill", width: 1080, height: 1920 },
  thumbnail: { label: "Video thumbnail, 1280 × 720", resize: "fill", width: 1280, height: 720 },
  a4: { label: "A4 print, 2480 × 3508", resize: "fit", width: 2480, height: 3508 },
}

const isExact = ({ resize, width, height }) => resize === "fill" && Boolean(width && height)

/** The shape to crop to, or null for the whole image. An exact size decides the shape itself. */
function ratioOf(settings) {
  if (isExact(settings)) return settings.width / settings.height
  return SHAPES[settings.shape].ratio ?? null
}

/** The size of an image after it was turned. */
export const turnedSize = ({ w, h }, turn) => (turn % 180 ? { w: h, h: w } : { w, h })

/**
 * What to cut out of an image, and how large to make it. The preview and the export both use this.
 *
 * @param {{ w: number, h: number }} image - Upright, as the camera meant it
 * @param {{ turn: number, focus: { x: number, y: number } }} edit - `turn` is clockwise. `focus` is
 *   where the crop sits, from 0 (left or top) to 1.
 * @param {Object} settings
 * @returns {{ seen: Object, crop: { x, y, w, h }, w: number, h: number, isSmaller: boolean, isReduced: boolean }}
 *   `crop` is in px of the turned image, whose size is `seen`. `isSmaller` means that the image is
 *   too small for the exact size, and `isReduced` that the result would be too large for a browser.
 */
export function planImage(image, { turn, focus }, settings) {
  const seen = turnedSize(image, turn)
  const ratio = ratioOf(settings)
  const crop = { x: 0, y: 0, w: seen.w, h: seen.h }
  if (ratio && seen.w / seen.h > ratio) crop.w = seen.h * ratio
  else if (ratio) crop.h = seen.w / ratio
  crop.x = (seen.w - crop.w) * focus.x
  crop.y = (seen.h - crop.h) * focus.y

  const { resize, width, height, percent, enlarge } = settings
  let scale = 1
  if (resize === "percent") scale = percent / 100
  else if (resize !== "none") {
    scale = Math.min(width ? width / crop.w : Infinity, height ? height / crop.h : Infinity)
    if (scale === Infinity || (scale > 1 && !enlarge)) scale = 1
  }
  const isFull = isExact(settings) && scale !== 1 // use the exact numbers, without rounding errors
  const wanted = isFull ? { w: width, h: height } : { w: crop.w * scale, h: crop.h * scale }

  const less = Math.min(1, MOST_SIDE / Math.max(wanted.w, wanted.h), Math.sqrt(MOST_PIXELS / (wanted.w * wanted.h)))
  const w = Math.max(1, Math.round(wanted.w * less))
  const h = Math.max(1, Math.round(wanted.h * less))
  return { seen, crop, w, h, isSmaller: isExact(settings) && w < width, isReduced: less < 1 }
}

/** Move the crop by px of the turned image. */
export function moveFocus({ seen, crop }, dx, dy) {
  const place = (at, size, whole) => (whole - size < 1e-6 ? 0.5 : Math.min(1, Math.max(0, at / (whole - size))))
  return { x: place(crop.x + dx, crop.w, seen.w), y: place(crop.y + dy, crop.h, seen.h) }
}

export const isCropped = ({ seen, crop }) => seen.w - crop.w > 1e-6 || seen.h - crop.h > 1e-6
