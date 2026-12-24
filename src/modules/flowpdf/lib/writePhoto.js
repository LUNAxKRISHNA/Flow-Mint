import { newPdf } from "./source"

const A4 = [595.28, 841.89]
const EDGE = 14.17 // 5 mm, which many printers leave empty

/**
 * A PDF with the same photo on two pages: first on A4, then on a page of its own shape. Only one of
 * them is used, so the choice can change later. The photo itself is stored once.
 * @param {{ blob: Blob, w: number, h: number }} photo - A JPEG or PNG, with its size in pixels
 */
export async function writePhoto({ blob, w, h }) {
  const pdf = await newPdf()
  const bytes = new Uint8Array(await blob.arrayBuffer())
  const image = await (blob.type === "image/png" ? pdf.embedPng(bytes) : pdf.embedJpg(bytes))
  const [pageW, pageH] = w > h ? A4.toReversed() : A4
  const scale = Math.min((pageW - 2 * EDGE) / w, (pageH - 2 * EDGE) / h)
  const place = { width: w * scale, height: h * scale }
  pdf.addPage([pageW, pageH]).drawImage(image, { ...place, x: (pageW - place.width) / 2, y: (pageH - place.height) / 2 })
  const ownScale = A4[1] / Math.max(w, h)
  const own = { width: w * ownScale, height: h * ownScale }
  pdf.addPage([own.width, own.height]).drawImage(image, { ...own, x: 0, y: 0 })
  return pdf.save({ objectsPerTick: Infinity })
}
