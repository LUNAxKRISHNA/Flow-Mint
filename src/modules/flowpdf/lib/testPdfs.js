// Small PDFs for the tests, made without real personal data
import { PDFDocument, StandardFonts, degrees } from "@cantoo/pdf-lib"
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs"
import { toPdfError } from "@/shared/pdf/pdfjs"

/** Page n says "<tag>-n" near its corner. */
export async function makePdf(tag, count, { size = [300, 500], turn = 0, crop, at = [90, 210], edit } = {}) {
  const doc = await PDFDocument.create()
  const font = await doc.embedFont(StandardFonts.Helvetica)
  for (let n = 1; n <= count; n++) {
    const page = doc.addPage(size)
    page.drawText(`${tag}-${n}`, { x: at[0], y: at[1], size: 20, font })
    page.setRotation(degrees(turn))
    if (crop) page.setCropBox(...crop)
  }
  await edit?.(doc)
  return doc.save()
}

export const toFile = (name, bytes) => new File([bytes], name, { type: "application/pdf" })

/** What `openPdf` does in the browser. */
export async function openInNode(file, options) {
  try {
    return await pdfjs.getDocument({ data: await file.arrayBuffer(), verbosity: 0, ...options }).promise
  } catch (err) {
    throw toPdfError(err)
  }
}

/** The text of every page, with its place in pt from the top left. */
export async function readTexts(file) {
  const doc = await openInNode(file)
  const pages = []
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n)
    const viewport = page.getViewport({ scale: 1 })
    const { items } = await page.getTextContent()
    pages.push({
      w: viewport.width,
      h: viewport.height,
      texts: items.filter((item) => item.str.trim()).map(({ str, transform }) => {
        const [x, y] = viewport.convertToViewportPoint(transform[4], transform[5])
        return { str, x, y }
      }),
    })
  }
  await doc.loadingTask.destroy()
  return pages
}
