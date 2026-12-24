/** Collects the objects of a PDF and writes the file around them. */
function createPdf() {
  const encoder = new TextEncoder()
  const parts = []
  const offsets = []
  let length = 0

  const write = (data) => {
    const part = typeof data === "string" ? encoder.encode(data) : data
    parts.push(part)
    length += part.size ?? part.length
  }

  write("%PDF-1.4\n")
  return {
    /** Objects are numbered from 1 in the order they are written. */
    writeObject(...content) {
      offsets.push(length)
      write(`${offsets.length} 0 obj\n`)
      content.forEach(write)
      write("\nendobj\n")
    },
    /** Object 1 has to be the catalog. */
    finish() {
      const xrefStart = length
      const entries = offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")
      write(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n${entries}`)
      write(`trailer\n<</Size ${offsets.length + 1}/Root 1 0 R>>\nstartxref\n${xrefStart}\n%%EOF\n`)
      return new Blob(parts, { type: "application/pdf" })
    },
  }
}

const writePageList = (pdf, ids) => {
  pdf.writeObject("<</Type/Catalog/Pages 2 0 R>>")
  pdf.writeObject(`<</Type/Pages/Kids[${ids.map((id) => `${id} 0 R`).join(" ")}]/Count ${ids.length}>>`)
}

/**
 * Build a PDF in which each page is filled by one JPEG.
 * The images stay in their blobs, so a long PDF does not have to fit in memory twice.
 *
 * @param {Blob[]} jpegs - One per page.
 * @param {{ w: number, h: number }} pixels - Dimensions of every JPEG.
 * @param {{ w: number, h: number }} page   - Page dimensions in pt.
 * @returns {Blob}
 */
export function jpegsToPdf(jpegs, pixels, page) {
  const pdf = createPdf()
  const pageObject = (i) => 3 + i * 3 // each page uses three objects: page, content, image
  const content = `q ${page.w} 0 0 ${page.h} 0 0 cm /Im0 Do Q`

  writePageList(pdf, jpegs.map((_, i) => pageObject(i)))
  jpegs.forEach((jpeg, i) => {
    const id = pageObject(i)
    pdf.writeObject(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${page.w} ${page.h}]/Contents ${id + 1} 0 R/Resources<</XObject<</Im0 ${id + 2} 0 R>>>>>>`)
    pdf.writeObject(`<</Length ${content.length}>>\nstream\n${content}\nendstream`)
    pdf.writeObject(
      `<</Type/XObject/Subtype/Image/Width ${pixels.w}/Height ${pixels.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpeg.size}>>\nstream\n`,
      jpeg,
      "\nendstream"
    )
  })
  return pdf.finish()
}

async function deflate(data) {
  const stream = new Blob([data]).stream().pipeThrough(new CompressionStream("deflate"))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

/** An image that `shapesToPdf` can put on its pages, with its transparency. */
export async function pdfImage({ data, width, height }) {
  const rgb = new Uint8Array(width * height * 3)
  const alpha = new Uint8Array(width * height)
  for (let i = 0; i < alpha.length; i++) {
    rgb.set(data.subarray(i * 4, i * 4 + 3), i * 3)
    alpha[i] = data[i * 4 + 3]
  }
  const [rgbBytes, alphaBytes] = await Promise.all([deflate(rgb), deflate(alpha)])
  return { width, height, rgbBytes, alphaBytes }
}

/**
 * Build a PDF from drawing instructions, which stay sharp at any size.
 *
 * @param {{ w: number, h: number, content: string }[]} pages - Size in pt. The content can use the image as `/Im0`.
 * @param {Object | null} [image] - From `pdfImage`, stored once for every page.
 * @returns {Promise<Blob>}
 */
export async function shapesToPdf(pages, image = null) {
  const pdf = createPdf()
  const firstPage = image ? 5 : 3
  writePageList(pdf, pages.map((_, i) => firstPage + i * 2))

  if (image) {
    const { width, height, rgbBytes, alphaBytes } = image
    const common = `<</Type/XObject/Subtype/Image/Width ${width}/Height ${height}/BitsPerComponent 8/Filter/FlateDecode`
    pdf.writeObject(`${common}/ColorSpace/DeviceRGB/SMask 4 0 R/Length ${rgbBytes.length}>>\nstream\n`, rgbBytes, "\nendstream")
    pdf.writeObject(`${common}/ColorSpace/DeviceGray/Length ${alphaBytes.length}>>\nstream\n`, alphaBytes, "\nendstream")
  }
  const resources = image ? "<</XObject<</Im0 3 0 R>>>>" : "<<>>"
  for (const [i, { w, h, content }] of pages.entries()) {
    const bytes = await deflate(content)
    pdf.writeObject(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Contents ${firstPage + i * 2 + 1} 0 R/Resources${resources}>>`)
    pdf.writeObject(`<</Filter/FlateDecode/Length ${bytes.length}>>\nstream\n`, bytes, "\nendstream")
  }
  return pdf.finish()
}
