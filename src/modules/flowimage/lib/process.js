import { markDrawer } from "@/shared/watermark/drawMark"
import { canMakeWebp, drawSmooth, makeCanvas, shrinkCanvas, toBlob } from "./canvas"
import { encodeWithin, nextScale } from "./compress"
import { isCropped, planImage } from "./plan"
import { stripPng } from "./stripPng"
import { outputType, TYPES } from "./types"

const THUMB_SIDE = 240 // px
const BEST_QUALITY = 0.92 // when a file size is asked for; more is hard to see
const MOST_SHRINKS = 8

/**
 * Read the size of an image, and make a small picture of it.
 * @returns {Promise<{ w: number, h: number, hasAlpha: boolean, thumb: Blob }>}
 * @throws when the browser cannot read it
 */
export async function readImage({ file }) {
  const bitmap = await createImageBitmap(file) // upright, as the camera meant it
  const { width: w, height: h } = bitmap
  const scale = Math.min(1, THUMB_SIDE / Math.max(w, h))
  const { canvas, ctx } = makeCanvas(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)), true)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
  let hasAlpha = false
  for (let i = 3; i < data.length && !hasAlpha; i += 4) hasAlpha = data[i] < 250 // a little less than full is rounding
  return { w, h, hasAlpha, thumb: await toBlob(canvas, hasAlpha ? "image/png" : "image/jpeg", 0.8) }
}

/** Cut out, turn, and resize. `background` fills what is see-through. */
function draw(bitmap, { turn }, { seen, crop, w, h }, background) {
  return drawSmooth((ctx, fullW, fullH) => {
    if (background) {
      ctx.fillStyle = background
      ctx.fillRect(0, 0, fullW, fullH)
    }
    ctx.scale(fullW / crop.w, fullH / crop.h)
    ctx.translate(seen.w / 2 - crop.x, seen.h / 2 - crop.y)
    ctx.rotate((turn * Math.PI) / 180)
    ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
  }, crop, w, h)
}

/** The original PNG without its hidden details, if nothing else changes. */
async function originalPng(image, edit, plan, mark) {
  if (image.kind !== "png" || edit.turn || isCropped(plan) || plan.w !== image.w || plan.h !== image.h || mark) return null
  const parts = stripPng(new Uint8Array(await image.file.arrayBuffer()))
  return parts && new Blob(parts, { type: TYPES.png.type })
}

/**
 * Make one finished image: turn and crop, resize, watermark, then convert and compress.
 *
 * @param {Object} job
 * @param {{ file: File, kind: string, w: number, h: number, hasAlpha: boolean }} job.image
 * @param {{ turn: number, focus: Object }} job.edit
 * @param {Object} job.settings
 * @param {Object | null} job.mark - From `readMark`
 * @returns {Promise<{ blob: Blob, w: number, h: number, type: string, fits: boolean }>} `fits` is
 *   false if it is still larger than the file size asked for
 */
export async function processImage({ image, edit, settings, mark }) {
  const plan = planImage(image, edit, settings)
  const type = outputType(settings.format, image, await canMakeWebp())
  const { type: mime, isLossy } = TYPES[type]
  const mostBytes = settings.limit === "size" ? settings.maxKb * 1000 : Infinity
  const quality = settings.limit === "size" ? BEST_QUALITY : settings.quality / 100

  const bitmap = await createImageBitmap(image.file)
  const drawMark = await markDrawer(mark)
  let { canvas, ctx } = draw(bitmap, edit, plan, type === "jpg" ? settings.background : null)
  bitmap.close()
  drawMark(ctx, { w: plan.w, h: plan.h })

  const encode = async () => {
    if (isLossy) return encodeWithin((value) => toBlob(canvas, mime, value), mostBytes, quality)
    const blob = await toBlob(canvas, mime)
    return { blob, fits: blob.size <= mostBytes }
  }
  let result = await encode()

  if (type === "png") {
    const original = await originalPng(image, edit, plan, mark)
    if (original && original.size < result.blob.size) result = { blob: original, fits: original.size <= mostBytes }
  } else if (type === image.kind && result.blob.size > image.file.size && plan.w * plan.h <= image.w * image.h) {
    // A higher quality than the original only makes the file larger, not better
    const smaller = await encodeWithin((value) => toBlob(canvas, mime, value), image.file.size, quality)
    if (smaller.fits) result = { ...smaller, fits: smaller.blob.size <= mostBytes }
  }

  for (let i = 0; i < MOST_SHRINKS && !result.fits && settings.mayShrink; i++) {
    const scale = nextScale(result.blob.size, mostBytes)
    const [w, h] = [Math.max(1, Math.round(canvas.width * scale)), Math.max(1, Math.round(canvas.height * scale))]
    canvas = shrinkCanvas(canvas, w, h).canvas
    result = await encode()
  }
  return { blob: result.blob, w: canvas.width, h: canvas.height, type, fits: result.fits }
}

/** The whole image, turned but not changed otherwise, and small enough to show quickly. */
export async function showOriginal({ image, edit, side }) {
  const plan = planImage(image, edit, { resize: "fit", width: side, height: side, shape: "original" })
  const bitmap = await createImageBitmap(image.file)
  const { canvas } = draw(bitmap, edit, plan, null)
  bitmap.close()
  return { blob: await toBlob(canvas, image.hasAlpha ? "image/png" : "image/jpeg", 0.9) }
}
