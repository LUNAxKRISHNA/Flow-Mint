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

/** Prepare what goes over the pages: added items, and a watermark. Same places as in the preview. */
async function overlayDrawer(pages, mark) {
  const pictures = new Map()
  const drawings = pages.flatMap(({ items = [] }) => items.map((item) => item.drawing))
  for (const drawing of mark ? [...drawings, mark] : drawings) {
    if (!pictures.has(drawing)) pictures.set(drawing, drawing.image ? await createImageBitmap(drawing.image.blob) : new Path2D(toSvgPath(drawing.commands)))
  }
  const draw = (ctx, drawing, { x, y, scale, angle }) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate((angle * Math.PI) / 180)
    ctx.scale(scale, scale)
    ctx.translate(-drawing.w / 2, -drawing.h / 2)
    ctx.globalAlpha = drawing.opacity ?? 1
    if (drawing.image) {
      ctx.imageSmoothingQuality = "high"
      ctx.drawImage(pictures.get(drawing), 0, 0, drawing.w, drawing.h)
    } else {
      ctx.fillStyle = drawing.color
      ctx.fill(pictures.get(drawing), "evenodd")
    }
    ctx.restore()
  }
  return (ctx, page, scale) => {
    ctx.save()
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    page.items?.forEach((item) => draw(ctx, item.drawing, item))
    if (mark) draw(ctx, mark, { ...placeMark(mark, seenSize(page)), angle: -mark.angle })
    ctx.restore()
  }
}

/**
 * Draw every page as an image, then download it, or a ZIP if there are several. For `run` of `useExport`.
 *
 * @param {Object} options
 * @param {{ doc: Object, index: number, box: number[], rotation: number, items?: Object[], name: string }[]} options.pages -
 *   `doc` is from pdfjs, `items` are from `placeItem`, and `name` is the filename without its extension
 * @param {{ type: keyof IMAGE_TYPES, dpi: number, mark: Object | null }} options.look
 * @param {string} options.zipName
 */
export async function exportImages({ pages, look, zipName, onProgress, signal }) {
  signal.throwIfAborted()
  const drawOverlay = await overlayDrawer(pages, look.mark)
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
        drawOverlay(canvas.getContext("2d"), page, scale)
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
