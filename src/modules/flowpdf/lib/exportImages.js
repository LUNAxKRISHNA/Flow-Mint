import { createEncoder, ENCODER_COUNT } from "@/shared/export/encoder"
import { ExportError } from "@/shared/export/exportPages"
import { createZip } from "@/shared/export/zip"
import { download } from "@/shared/files/download"
import { uniqueFilename } from "@/shared/files/filenames"
import { toSvgPath } from "@/shared/qr/path"
import { IMAGE_TYPES, imageSize } from "./images"
import { seenSize } from "./sheet"
import { placeMark } from "./watermark"

const MOST_BYTES = 2 * 1024 ** 3 // well inside the 4 GB that a ZIP can hold

/** Prepare a watermark, so that it can be drawn on any page. Same place as in the preview. */
async function markDrawer(mark) {
  if (!mark) return () => {}
  const picture = mark.image ? await createImageBitmap(mark.image.blob) : new Path2D(toSvgPath(mark.commands))
  return (ctx, page, scale) => {
    const place = placeMark(mark, seenSize(page))
    ctx.save()
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.translate(place.x, place.y)
    ctx.rotate((-mark.angle * Math.PI) / 180)
    ctx.scale(place.scale, place.scale)
    ctx.translate(-mark.w / 2, -mark.h / 2)
    ctx.globalAlpha = mark.opacity
    if (mark.image) {
      ctx.imageSmoothingQuality = "high"
      ctx.drawImage(picture, 0, 0, mark.w, mark.h)
    } else {
      ctx.fillStyle = mark.color
      ctx.fill(picture, "evenodd")
    }
    ctx.restore()
  }
}

/**
 * Draw every page as an image, then download it, or a ZIP if there are several. For `run` of `useExport`.
 *
 * @param {Object} options
 * @param {{ doc: Object, index: number, box: number[], rotation: number, name: string }[]} options.pages -
 *   `doc` is from pdfjs, and `name` is the filename without its extension
 * @param {{ type: keyof IMAGE_TYPES, dpi: number, mark: Object | null }} options.look
 * @param {string} options.zipName
 */
export async function exportImages({ pages, look, zipName, onProgress, signal }) {
  signal.throwIfAborted()
  const drawMark = await markDrawer(look.mark)
  const blobs = new Array(pages.length)
  const running = new Set()
  let next = 0
  let done = 0
  let bytes = 0

  const work = async (encoder) => {
    const canvas = document.createElement("canvas")
    while (next < pages.length) {
      const i = next++
      const page = pages[i]
      let task
      try {
        const { w, h, scale } = imageSize(page, look.dpi)
        canvas.width = w
        canvas.height = h
        const source = await page.doc.getPage(page.index + 1)
        signal.throwIfAborted()
        // As it would be printed, so with filled-in fields but without hidden notes
        task = source.render({ canvas, viewport: source.getViewport({ scale, rotation: page.rotation }), intent: "print" })
        running.add(task)
        await task.promise
        drawMark(canvas.getContext("2d"), page, scale)
        blobs[i] = await encoder.encode(canvas)
      } catch (err) {
        signal.throwIfAborted()
        console.error("Could not draw page:", err)
        throw new ExportError(`Page ${i + 1} could not be drawn. Choose a lower sharpness, or remove the page.`, { cause: err })
      } finally {
        running.delete(task)
      }
      signal.throwIfAborted()
      done++
      bytes += blobs[i].size
      // Judge from the first few images instead of failing near the end
      if (done >= Math.min(10, pages.length) && (bytes / done) * pages.length > MOST_BYTES) {
        throw new ExportError("These images would be over 2 GB together. Use JPG, a lower sharpness, or fewer pages.")
      }
      onProgress(done)
    }
  }

  const cancelled = new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason), { once: true }))
  const encoders = Array.from({ length: Math.min(ENCODER_COUNT, pages.length) }, () => createEncoder(IMAGE_TYPES[look.type].type))
  try {
    await Promise.race([Promise.all(encoders.map(work)), cancelled])
  } finally {
    next = pages.length // after an error or cancel, start no more pages
    running.forEach((task) => task.cancel())
    encoders.forEach((encoder) => encoder.close())
  }

  const taken = new Set()
  const files = blobs.map((blob, i) => ({ name: uniqueFilename(`${pages[i].name}.${look.type}`, taken), blob }))
  const result = files.length === 1 ? files[0] : { name: zipName, blob: await createZip(files, signal) }
  signal.throwIfAborted()
  download(result.blob, result.name)
}
