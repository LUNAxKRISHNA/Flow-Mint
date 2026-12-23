import { zipSync } from "fflate"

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

async function loadImage(src) {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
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

async function canvasToBytes(canvas, type, quality) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, quality))
  if (!blob) throw new Error("Could not encode the rendered page")
  return new Uint8Array(await blob.arrayBuffer())
}

/**
 * Build a single-page PDF whose page is filled by one JPEG.
 * @param {Uint8Array} jpeg
 * @param {{ w: number, h: number }} pixels - JPEG dimensions.
 * @param {{ w: number, h: number }} page   - Page dimensions in pt.
 * @returns {Uint8Array}
 */
export function jpegToPdf(jpeg, pixels, page) {
  const encoder = new TextEncoder()
  const chunks = []
  const offsets = []
  let length = 0

  const write = (data) => {
    const bytes = typeof data === "string" ? encoder.encode(data) : data
    chunks.push(bytes)
    length += bytes.length
  }
  const writeObject = (...parts) => {
    offsets.push(length)
    write(`${offsets.length} 0 obj\n`)
    parts.forEach(write)
    write("\nendobj\n")
  }

  const content = `q ${page.w} 0 0 ${page.h} 0 0 cm /Im0 Do Q`

  write("%PDF-1.4\n")
  writeObject("<</Type/Catalog/Pages 2 0 R>>")
  writeObject("<</Type/Pages/Kids[3 0 R]/Count 1>>")
  writeObject(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${page.w} ${page.h}]/Contents 4 0 R/Resources<</XObject<</Im0 5 0 R>>>>>>`)
  writeObject(`<</Length ${content.length}>>\nstream\n${content}\nendstream`)
  writeObject(
    `<</Type/XObject/Subtype/Image/Width ${pixels.w}/Height ${pixels.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpeg.length}>>\nstream\n`,
    jpeg,
    "\nendstream"
  )

  const xrefStart = length
  const entries = offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")
  write(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n${entries}`)
  write(`trailer\n<</Size ${offsets.length + 1}/Root 1 0 R>>\nstartxref\n${xrefStart}\n%%EOF\n`)

  const pdf = new Uint8Array(length)
  let position = 0
  for (const chunk of chunks) {
    pdf.set(chunk, position)
    position += chunk.length
  }
  return pdf
}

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

/**
 * Core bulk generation function.
 *
 * @param {Object} options
 * @param {Object[]} options.rows          - Array of CSV row objects.
 * @param {Object[]} options.placeholders  - Placeholder definitions from the editor.
 * @param {Object}   options.mappings      - { placeholderId: csvHeaderName }
 * @param {string}   options.templateImage - DataURL of the background template.
 * @param {{ w: number, h: number }} options.canvasSize - Canvas dimensions in px.
 * @param {"pdf"|"png"} options.exportFormat
 * @param {(current: number, total: number) => void} options.onProgress - Progress callback.
 */
export async function runBulkGeneration({
  rows,
  placeholders,
  mappings,
  templateImage,
  canvasSize,
  exportFormat,
  filenameHeader,
  onProgress,
}) {
  const total = rows.length
  const isPdf = exportFormat === "pdf"
  const ext = isPdf ? "pdf" : "png"
  const files = {}
  const takenNames = new Set()

  const [background] = await Promise.all([
    templateImage ? loadImage(templateImage) : null,
    loadFonts(rows, placeholders, mappings),
  ])

  const canvas = document.createElement("canvas")
  canvas.width = canvasSize.w * RENDER_SCALE
  canvas.height = canvasSize.h * RENDER_SCALE
  const ctx = canvas.getContext("2d")
  ctx.scale(RENDER_SCALE, RENDER_SCALE)
  ctx.imageSmoothingQuality = "high"

  for (let i = 0; i < total; i++) {
    const row = rows[i]

    ctx.fillStyle = "#ffffff"
    ctx.fillRect(0, 0, canvasSize.w, canvasSize.h)
    if (background) ctx.drawImage(background, 0, 0, canvasSize.w, canvasSize.h)
    drawFields(ctx, placeholders, row, mappings)

    let bytes
    if (isPdf) {
      const jpeg = await canvasToBytes(canvas, "image/jpeg", 0.95)
      const pxToPt = (px) => (px * 72) / 96
      bytes = jpegToPdf(
        jpeg,
        { w: canvas.width, h: canvas.height },
        { w: pxToPt(canvasSize.w), h: pxToPt(canvasSize.h) }
      )
    } else {
      bytes = await canvasToBytes(canvas, "image/png")
    }
    files[uniqueFilename(rowFilename(row, i, ext, filenameHeader), takenNames)] = bytes

    onProgress(i + 1, total)

    // Yield to keep the UI responsive every 5 items
    if (i % 5 === 4) await new Promise((r) => setTimeout(r, 0))
  }

  // JPEG and PNG data is already compressed, so store it as is
  const zipBlob = new Blob([zipSync(files, { level: 0 })], { type: "application/zip" })

  const link = document.createElement("a")
  link.href = URL.createObjectURL(zipBlob)
  link.download = `flowmint_bulk_${ext}_${Date.now()}.zip`
  link.click()
  URL.revokeObjectURL(link.href)
}
