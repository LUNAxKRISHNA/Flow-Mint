import { EXPORT_FORMATS } from "@/constants/export"
import { createEncoder, ENCODER_COUNT } from "./encoder"
import { jpegsToPdf } from "./pdf"
import { createZip } from "./zip"

const RENDER_SCALE = 2 // 2x for high-res
const TEXT_PADDING = 8 // px, matches the horizontal padding of fields in the editor
const FONT_WEIGHTS = { Bold: 700, Medium: 500 }

function fontOf(ph, size = ph.fontSize) {
  return `${ph.fontStyle} ${FONT_WEIGHTS[ph.fontWeight] ?? 400} ${size}px ${ph.fontFamily}, Inter, sans-serif`
}

function textOf(ph, row, mappings) {
  const header = mappings[ph.id]
  const value = header ? (row[header] ?? "") : `{{${ph.key}}}`
  return String(value).replace(/\s+/g, " ").trim()
}

/**
 * Canvas text silently falls back to another font if the web font isn't loaded yet,
 * so load every font (and the character subsets the data needs) up front.
 */
export async function loadFonts(rows, placeholders, mappings) {
  await Promise.all(
    placeholders.map((ph) => {
      const chars = new Set(rows.map((row) => textOf(ph, row, mappings)).join(""))
      return document.fonts.load(fontOf(ph), [...chars].join("") || " ").catch(() => {})
    })
  )
}

/**
 * A canvas at export size. It is kept in ordinary memory, because copying pages back from
 * the graphics card is slower than drawing them.
 */
function createPage({ w, h }) {
  const canvas = document.createElement("canvas")
  canvas.width = w * RENDER_SCALE
  canvas.height = h * RENDER_SCALE
  return { canvas, ctx: canvas.getContext("2d", { willReadFrequently: true }) }
}

/** The template on white at export size, so that it is decoded and scaled only once. */
async function renderBackground(templateImage, canvasSize) {
  const { canvas, ctx } = createPage(canvasSize)
  ctx.fillStyle = "#ffffff"
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  if (templateImage) {
    const img = new Image()
    img.src = templateImage
    await img.decode()
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  }
  return canvas
}

/** Font size for text of the given width at full size: smaller when the field shrinks to fit. */
export function fittedFontSize(ph, textWidth) {
  const available = ph.width - 2 * TEXT_PADDING
  if (!ph.shrinkToFit || textWidth <= available) return ph.fontSize
  return Math.max(1, ph.fontSize * (available / textWidth))
}

/** Draw every field of one row. Coordinates are canvas pixels. */
export function drawFields(ctx, placeholders, row, mappings) {
  for (const ph of placeholders) drawField(ctx, ph, textOf(ph, row, mappings))
}

/** Draw one field: vertically centered, single line, clipped to its box. */
function drawField(ctx, ph, text) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(ph.x, ph.y, ph.width, ph.height)
  ctx.clip()

  ctx.font = fontOf(ph)
  ctx.font = fontOf(ph, fittedFontSize(ph, ctx.measureText(text).width))
  ctx.fillStyle = "#1a1a1a" // kept if ph.color is not a valid color
  ctx.fillStyle = ph.color
  ctx.textAlign = ph.align
  ctx.textBaseline = "alphabetic"

  const x =
    ph.align === "center" ? ph.x + ph.width / 2
    : ph.align === "right" ? ph.x + ph.width - TEXT_PADDING
    : ph.x + TEXT_PADDING
  const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = ctx.measureText(text)
  ctx.fillText(text, x, ph.y + (ph.height + ascent - descent) / 2)
  ctx.restore()
}

const MAX_TOTAL_BYTES = 2 * 1024 ** 3 // well inside the 4 GB that a ZIP can hold

/** A problem with an export that the user can fix. The message is shown to them. */
export class ExportError extends Error {}

/**
 * Generate a filename for a given row index.
 * Uses the first value in the row as a prefix if available.
 * @param {Object} row
 * @param {number} index
 * @param {string} ext
 * @returns {string}
 */
export function rowFilename(row, index, ext, filenameHeader) {
  const val = filenameHeader ? row[filenameHeader] : Object.values(row)[0]
  
  // Create a safe slug: alphanumeric, underscores, hyphens
  const slug = val
    ? String(val).replace(/[^a-z0-9\-_]/gi, "_").trim()
    : `record_${String(index + 1).padStart(3, "0")}`

  // Ensure it's not empty after cleaning and not too long
  const finalSlug = slug.slice(0, 64) || `record_${String(index + 1).padStart(3, "0")}`
  
  return `${finalSlug}.${ext}`
}

/**
 * Add a number to a filename that is already taken: "Alice.pdf" → "Alice_2.pdf".
 * Ignores case, because "alice.pdf" and "Alice.pdf" are the same file on Windows and macOS.
 * @param {string} filename
 * @param {Set<string>} taken - Lowercased names used so far; the result is added to it.
 * @returns {string}
 */
export function uniqueFilename(filename, taken) {
  const dot = filename.lastIndexOf(".")
  let name = filename
  for (let n = 2; taken.has(name.toLowerCase()); n++) {
    name = `${filename.slice(0, dot)}_${n}${filename.slice(dot)}`
  }
  taken.add(name.toLowerCase())
  return name
}

function download(blob, filename) {
  const link = document.createElement("a")
  link.href = URL.createObjectURL(blob)
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000) // large files can take a while to start
}

/**
 * Render every row and return the images in order.
 * Rows are drawn one at a time while earlier ones are still being encoded.
 */
async function renderRows({ rows, placeholders, mappings, templateImage, canvasSize, type, onProgress, signal }) {
  const [background] = await Promise.all([
    renderBackground(templateImage, canvasSize),
    loadFonts(rows, placeholders, mappings),
  ])

  const { canvas, ctx } = createPage(canvasSize)
  ctx.scale(RENDER_SCALE, RENDER_SCALE)

  const images = new Array(rows.length)
  let next = 0
  let done = 0
  let bytes = 0

  const work = async (encoder) => {
    while (next < rows.length) {
      signal?.throwIfAborted()
      const i = next++

      ctx.drawImage(background, 0, 0, canvasSize.w, canvasSize.h)
      drawFields(ctx, placeholders, rows[i], mappings)

      images[i] = await encoder.encode(canvas)
      signal?.throwIfAborted()
      done++
      bytes += images[i].size
      // Judge from the first few files instead of failing near the end
      if (done >= Math.min(10, rows.length) && (bytes / done) * rows.length > MAX_TOTAL_BYTES) {
        throw new ExportError("These files would be over 2 GB together. Use PDF, or split the CSV into smaller files.")
      }
      onProgress(done, rows.length)
      await new Promise((resolve) => setTimeout(resolve, 0)) // lets the page redraw
    }
  }

  const cancelled = new Promise((_, reject) => {
    signal?.addEventListener("abort", () => reject(signal.reason), { once: true })
  })
  const encoders = Array.from({ length: Math.min(ENCODER_COUNT, rows.length) }, () => createEncoder(type))
  try {
    await Promise.race([Promise.all(encoders.map(work)), cancelled])
  } finally {
    next = rows.length // after an error or cancel, start no more rows
    encoders.forEach((encoder) => encoder.close())
  }
  return { images, pixels: { w: canvas.width, h: canvas.height } }
}

/**
 * Create one document per row and download them.
 *
 * @param {Object} options
 * @param {Object[]} options.rows          - Array of CSV row objects.
 * @param {Object[]} options.placeholders  - Placeholder definitions from the editor.
 * @param {Object}   options.mappings      - { placeholderId: csvHeaderName }
 * @param {string}   options.templateImage - DataURL of the background template.
 * @param {{ w: number, h: number }} options.canvasSize - Canvas dimensions in px.
 * @param {keyof EXPORT_FORMATS} options.exportFormat
 * @param {string}   options.filenameHeader - Column used to name the files.
 * @param {(current: number, total: number) => void} options.onProgress
 * @param {AbortSignal} [options.signal]   - Cancels the export, which then throws an AbortError.
 * @throws {ExportError} when the export is too large
 */
export async function runBulkGeneration({ canvasSize, exportFormat, filenameHeader, ...options }) {
  const { rows, signal } = options
  const { type } = EXPORT_FORMATS[exportFormat]
  const { images, pixels } = await renderRows({ ...options, canvasSize, type })

  const pxToPt = (px) => (px * 72) / 96
  const page = { w: pxToPt(canvasSize.w), h: pxToPt(canvasSize.h) }

  if (exportFormat === "combined-pdf") {
    download(jpegsToPdf(images, pixels, page), `flowmint_combined_${Date.now()}.pdf`)
    return
  }

  const takenNames = new Set()
  const files = images.map((image, i) => ({
    name: uniqueFilename(rowFilename(rows[i], i, exportFormat, filenameHeader), takenNames),
    blob: exportFormat === "pdf" ? jpegsToPdf([image], pixels, page) : image,
  }))
  const zip = await createZip(files, signal)
  signal?.throwIfAborted()
  download(zip, `flowmint_bulk_${exportFormat}_${Date.now()}.zip`)
}
