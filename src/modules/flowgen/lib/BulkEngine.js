import { createPage, exportPages, makePageFiles } from "@/shared/export/exportPages"
import { rowFilename } from "@/shared/files/filenames"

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

/** The template on white at export size, so that it is decoded and scaled only once. */
async function renderBackground(templateImage, canvasSize) {
  const { canvas, ctx } = createPage(canvasSize)
  ctx.fillStyle = "#ffffff"
  ctx.fillRect(0, 0, canvasSize.w, canvasSize.h)
  if (templateImage) {
    const img = new Image()
    img.src = templateImage
    await img.decode()
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(img, 0, 0, canvasSize.w, canvasSize.h)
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

/**
 * Create one document per row and download them.
 *
 * @param {Object} options
 * @param {Object[]} options.rows          - Array of CSV row objects.
 * @param {Object[]} options.placeholders  - Placeholder definitions from the editor.
 * @param {Object}   options.mappings      - { placeholderId: csvHeaderName }
 * @param {string}   options.templateImage - DataURL of the background template.
 * @param {{ w: number, h: number }} options.canvasSize - Canvas dimensions in px.
 * @param {{ w: number, h: number }} [options.pageSize] - PDF page size in pt; follows the canvas if not given.
 * @param {keyof EXPORT_FORMATS} options.exportFormat
 * @param {string}   options.filenameHeader - Column used to name the files.
 * @param {(current: number, total: number) => void} options.onProgress
 * @param {AbortSignal} [options.signal]   - Cancels the export, which then throws an AbortError.
 * @throws {ExportError} when the export is too large
 */
export const runBulkGeneration = async (options) => exportPages(await preparePages(options))

/**
 * Create one document per row and return them in order, instead of downloading them.
 * Takes the options of `runBulkGeneration`, with "pdf" or "png" as the format.
 * @returns {Promise<{ name: string, blob: Blob }[]>}
 */
export const makeDocuments = async (options) => makePageFiles(await preparePages(options))

/** Load what the pages need, and turn the options into those of `exportPages`. */
async function preparePages({
  rows, placeholders, mappings, templateImage, canvasSize, pageSize, exportFormat, filenameHeader, onProgress, signal,
}) {
  const [background] = await Promise.all([
    renderBackground(templateImage, canvasSize),
    loadFonts(rows, placeholders, mappings),
  ])
  return {
    count: rows.length,
    size: canvasSize,
    pageSize,
    format: exportFormat,
    drawPage: (ctx, i) => {
      ctx.drawImage(background, 0, 0, canvasSize.w, canvasSize.h)
      drawFields(ctx, placeholders, rows[i], mappings)
    },
    nameOf: (i) => rowFilename(rows[i], i, filenameHeader),
    onProgress,
    signal,
  }
}
