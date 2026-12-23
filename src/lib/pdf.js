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
  const encoder = new TextEncoder()
  const parts = []
  const offsets = []
  let length = 0

  const write = (data) => {
    const part = typeof data === "string" ? encoder.encode(data) : data
    parts.push(part)
    length += part.size ?? part.length
  }
  const writeObject = (...content) => {
    offsets.push(length)
    write(`${offsets.length} 0 obj\n`)
    content.forEach(write)
    write("\nendobj\n")
  }

  // Objects 1 and 2 are the catalog and page list; each page then uses three: page, content, image
  const pageObject = (i) => 3 + i * 3
  const content = `q ${page.w} 0 0 ${page.h} 0 0 cm /Im0 Do Q`

  write("%PDF-1.4\n")
  writeObject("<</Type/Catalog/Pages 2 0 R>>")
  writeObject(`<</Type/Pages/Kids[${jpegs.map((_, i) => `${pageObject(i)} 0 R`).join(" ")}]/Count ${jpegs.length}>>`)
  jpegs.forEach((jpeg, i) => {
    const id = pageObject(i)
    writeObject(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${page.w} ${page.h}]/Contents ${id + 1} 0 R/Resources<</XObject<</Im0 ${id + 2} 0 R>>>>>>`)
    writeObject(`<</Length ${content.length}>>\nstream\n${content}\nendstream`)
    writeObject(
      `<</Type/XObject/Subtype/Image/Width ${pixels.w}/Height ${pixels.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpeg.size}>>\nstream\n`,
      jpeg,
      "\nendstream"
    )
  })

  const xrefStart = length
  const entries = offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")
  write(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n${entries}`)
  write(`trailer\n<</Size ${offsets.length + 1}/Root 1 0 R>>\nstartxref\n${xrefStart}\n%%EOF\n`)

  return new Blob(parts, { type: "application/pdf" })
}
