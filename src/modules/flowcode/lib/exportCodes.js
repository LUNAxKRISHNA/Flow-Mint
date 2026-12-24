import { exportFiles } from "@/shared/export/exportFiles"
import { createPage, exportPages } from "@/shared/export/exportPages"
import { pdfImage, shapesToPdf } from "@/shared/export/pdf"
import { download } from "@/shared/files/download"
import { rowFilename } from "@/shared/files/filenames"
import { drawCode } from "@/shared/qr/drawing"
import { drawOnCanvas, toPdfPage, toSvg } from "@/shared/qr/output"
import { loadCaptionFont, outlineText } from "@/shared/qr/outlineText"
import { loadImage } from "./logo"

const ONE_FILE = {
  png: { short: "PNG", label: "PNG image", detail: "For screens and documents" },
  svg: { short: "SVG", label: "SVG drawing", detail: "Sharp at any size, for design apps" },
  pdf: { short: "PDF", label: "PDF file", detail: "Sharp at any size, for printing" },
}

export const FORMATS = {
  one: ONE_FILE,
  csv: {
    png: { short: "PNG", label: "PNG images", detail: "One per row, in a ZIP" },
    svg: { short: "SVG", label: "SVG drawings", detail: "One per row, in a ZIP" },
    pdf: { short: "PDF", label: "PDF files", detail: "One per row, in a ZIP" },
    "combined-pdf": { short: "1 PDF", label: "Single PDF", detail: "One page per row, to print" },
  },
}

const svgBlob = (drawing) => new Blob([toSvg(drawing)], { type: "image/svg+xml" })

async function readPixels({ src, w, h }) {
  const image = await loadImage(src)
  const { ctx } = createPage({ w, h }, 1)
  ctx.drawImage(image, 0, 0, w, h)
  return ctx.getImageData(0, 0, w, h)
}

async function pngBlob(drawing, logoImage) {
  const { canvas, ctx } = createPage({ w: drawing.width, h: drawing.height }, 1)
  drawOnCanvas(ctx, drawing, logoImage)
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"))
  if (!blob) throw new Error("Could not encode the image")
  return blob
}

/** Download a single code. */
export async function exportOne({ text, design, format, name }) {
  if (design.caption) await loadCaptionFont(design.captionFont, design.caption)
  const drawing = drawCode(text, design, { outlineText })
  const { logo } = design
  const blob =
    format === "svg" ? svgBlob(drawing)
    : format === "pdf" ? await shapesToPdf([toPdfPage(drawing)], logo && (await pdfImage(await readPixels(logo))))
    : await pngBlob(drawing, logo && (await loadImage(logo.src)))
  download(blob, `${rowFilename({ name }, 0)}.${format}`)
}

/**
 * Download one code per row.
 *
 * @param {Object} options
 * @param {Object[]} options.rows - Only rows that can become a code
 * @param {{ content: string, filename: string | null, caption: string | null }} options.columns
 * @param {keyof FORMATS["csv"]} options.format
 * @param {(current: number, total: number) => void} options.onProgress
 * @param {AbortSignal} options.signal
 */
export async function exportRows({ rows, columns, design, format, onProgress, signal }) {
  const count = rows.length
  const captionOf = (row) => (columns.caption ? row[columns.caption] ?? "" : design.caption)
  const hasCaption = Boolean(columns.caption || design.caption)
  if (hasCaption) await loadCaptionFont(design.captionFont, [...new Set(rows.map(captionOf).join(""))].join(""))

  const drawRow = (i) => drawCode(rows[i][columns.content], design, { caption: captionOf(rows[i]), hasCaption, outlineText })
  const nameOf = (i) => rowFilename(rows[i], i, columns.filename)
  const { logo } = design

  if (format === "png") {
    const { width, height } = drawRow(0)
    const logoImage = logo && (await loadImage(logo.src))
    await exportPages({
      count, format, nameOf, onProgress, signal,
      size: { w: width, h: height },
      scale: 1,
      drawPage: (ctx, i) => drawOnCanvas(ctx, drawRow(i), logoImage),
    })
    return
  }
  if (format === "svg") {
    await exportFiles({ count, extension: "svg", makeFile: (i) => svgBlob(drawRow(i)), nameOf, onProgress, signal })
    return
  }

  const image = logo && (await pdfImage(await readPixels(logo)))
  if (format === "pdf") {
    await exportFiles({ count, extension: "pdf", makeFile: (i) => shapesToPdf([toPdfPage(drawRow(i))], image), nameOf, onProgress, signal })
    return
  }

  const pages = []
  for (let i = 0; i < count; i++) {
    signal.throwIfAborted()
    pages.push(toPdfPage(drawRow(i)))
    onProgress(i + 1, count)
    await new Promise((resolve) => setTimeout(resolve, 0)) // lets the page redraw
  }
  const pdf = await shapesToPdf(pages, image)
  signal.throwIfAborted()
  download(pdf, `flowmint_combined_${Date.now()}.pdf`)
}
