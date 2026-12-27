import { download } from "@/shared/files/download"
import { uniqueFilename } from "@/shared/files/filenames"
import { createEncoder, ENCODER_COUNT } from "./encoder"
import { EXPORT_FORMATS } from "./formats"
import { jpegsToPdf } from "./pdf"
import { createZip } from "./zip"

const RENDER_SCALE = 2 // 2x for high-res
const MAX_TOTAL_BYTES = 2 * 1024 ** 3 // well inside the 4 GB that a ZIP can hold

/** A problem with an export that the user can fix. The message is shown to them. */
export class ExportError extends Error {}

/**
 * A canvas at export size, scaled so that drawing uses page pixels. It is kept in ordinary
 * memory, because copying pages back from the graphics card is slower than drawing them.
 */
export function createPage({ w, h }, scale = RENDER_SCALE) {
  const canvas = document.createElement("canvas")
  canvas.width = w * scale
  canvas.height = h * scale
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  ctx.scale(scale, scale)
  return { canvas, ctx }
}

/**
 * Draw every page and return the images in order.
 * Pages are drawn one at a time while earlier ones are still being encoded.
 */
async function renderPages({ count, size, scale, type, drawPage, onProgress, signal }) {
  signal?.throwIfAborted()
  const { canvas, ctx } = createPage(size, scale)

  const images = new Array(count)
  let next = 0
  let done = 0
  let bytes = 0

  const work = async (encoder) => {
    while (next < count) {
      signal?.throwIfAborted()
      const i = next++

      drawPage(ctx, i)

      images[i] = await encoder.encode(canvas)
      signal?.throwIfAborted()
      done++
      bytes += images[i].size
      // Judge from the first few files instead of failing near the end
      if (done >= Math.min(10, count) && (bytes / done) * count > MAX_TOTAL_BYTES) {
        throw new ExportError("These files would be over 2 GB together. Use PDF, or split the CSV into smaller files.")
      }
      onProgress(done, count)
      await new Promise((resolve) => setTimeout(resolve, 0)) // lets the page redraw
    }
  }

  const cancelled = new Promise((_, reject) => {
    signal?.addEventListener("abort", () => reject(signal.reason), { once: true })
  })
  const encoders = Array.from({ length: Math.min(ENCODER_COUNT, count) }, () => createEncoder(type))
  try {
    await Promise.race([Promise.all(encoders.map(work)), cancelled])
  } finally {
    next = count // after an error or cancel, start no more pages
    encoders.forEach((encoder) => encoder.close())
  }
  return { images, pixels: { w: canvas.width, h: canvas.height } }
}

const pxToPt = (px) => (px * 72) / 96
const pageOf = (size, pageSize) => pageSize ?? { w: pxToPt(size.w), h: pxToPt(size.h) }

/**
 * Draw pages and return one file for each, in order. Takes the options of `exportPages`.
 * @param {"pdf" | "png"} options.format
 * @returns {Promise<{ name: string, blob: Blob }[]>}
 */
export async function makePageFiles({ size, pageSize, format, nameOf, ...options }) {
  const { images, pixels } = await renderPages({ size, type: EXPORT_FORMATS[format].type, ...options })
  const takenNames = new Set()
  return images.map((image, i) => ({
    name: uniqueFilename(`${nameOf(i)}.${format}`, takenNames),
    blob: format === "pdf" ? jpegsToPdf([image], pixels, pageOf(size, pageSize)) : image,
  }))
}

/**
 * Draw pages and download them, as a ZIP or as one PDF.
 *
 * @param {Object} options
 * @param {number} options.count
 * @param {{ w: number, h: number }} options.size - Page size in px, for drawing.
 * @param {{ w: number, h: number }} [options.pageSize] - PDF page size in pt, by default `size` at 96 dpi.
 * @param {number} [options.scale] - Pixels of the image per px of the page.
 * @param {keyof EXPORT_FORMATS} options.format
 * @param {(ctx: CanvasRenderingContext2D, index: number) => void} options.drawPage
 *   Must cover the whole page, because one canvas is reused.
 * @param {(index: number) => string} options.nameOf - Filename without extension, for a ZIP.
 * @param {(current: number, total: number) => void} options.onProgress
 * @param {AbortSignal} [options.signal]   - Cancels the export, which then throws an AbortError.
 * @throws {ExportError} when the export is too large
 */
export async function exportPages(options) {
  const { size, pageSize, format, signal } = options
  if (format === "combined-pdf") {
    const { images, pixels } = await renderPages({ ...options, type: EXPORT_FORMATS[format].type })
    download(jpegsToPdf(images, pixels, pageOf(size, pageSize)), `flowmint_combined_${Date.now()}.pdf`)
    return
  }
  const zip = await createZip(await makePageFiles(options), signal)
  signal?.throwIfAborted()
  download(zip, `flowmint_bulk_${format}_${Date.now()}.zip`)
}
