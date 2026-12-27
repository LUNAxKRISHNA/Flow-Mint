const CHECK_FROM = 16_000_000 // px; some versions of Safari leave larger canvases empty

/**
 * A canvas, also in a background worker. Throws if the browser cannot make one this large.
 * `isRead` keeps it in ordinary memory, which is faster if its pixels are read more than once.
 */
export function makeCanvas(w, h, isRead = false) {
  const canvas = globalThis.OffscreenCanvas ? new OffscreenCanvas(w, h) : Object.assign(document.createElement("canvas"), { width: w, height: h })
  const ctx = canvas.getContext("2d", { willReadFrequently: isRead })
  if (!ctx) throw new Error("No canvas")
  if (w * h > CHECK_FROM) {
    ctx.fillRect(0, 0, 1, 1)
    if (!ctx.getImageData(0, 0, 1, 1).data[3]) throw new Error("The canvas is too large")
    ctx.clearRect(0, 0, 1, 1)
  }
  ctx.imageSmoothingQuality = "high"
  return { canvas, ctx }
}

/** @throws if the browser saved another type instead, as Safari does for WebP */
export async function toBlob(canvas, type, quality) {
  const blob = canvas.convertToBlob
    ? await canvas.convertToBlob({ type, quality })
    : await new Promise((resolve) => canvas.toBlob(resolve, type, quality))
  if (blob?.type !== type) throw new Error(`Could not save as ${type}`)
  return blob
}

let webp = null
/** Whether this browser can make WebP files. */
export const canMakeWebp = () => (webp ??= toBlob(makeCanvas(1, 1).canvas, "image/webp", 0.8).then(() => true, () => false))

/**
 * Draw something at another size. It is halved as often as possible first, because browsers skip
 * pixels when they shrink by more than that at once.
 * @param {(ctx: Object, w: number, h: number) => void} draw - Draws it so that it fills `w` by `h`
 * @param {{ w: number, h: number }} source - Its own size
 */
export function drawSmooth(draw, source, w, h) {
  let steps = 0
  while (w * 2 ** (steps + 1) <= source.w && h * 2 ** (steps + 1) <= source.h) steps++
  const size = (step) => [w * 2 ** step, h * 2 ** step]
  let current = makeCanvas(...size(steps))
  draw(current.ctx, ...size(steps))
  while (steps--) {
    const next = makeCanvas(...size(steps))
    next.ctx.drawImage(current.canvas, 0, 0, ...size(steps))
    current = next
  }
  return current
}

export const shrinkCanvas = (canvas, w, h) =>
  drawSmooth((ctx, fullW, fullH) => ctx.drawImage(canvas, 0, 0, fullW, fullH), { w: canvas.width, h: canvas.height }, w, h)
