import { describe, expect, it } from "vitest"
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs"
import { jpegsToPdf } from "./pdf"

const jpeg = () => new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])])
const build = (count) =>
  jpegsToPdf(Array.from({ length: count }, jpeg), { w: 1800, h: 1240 }, { w: 675, h: 465 }).arrayBuffer()

describe("jpegsToPdf", () => {
  it.each([1, 3])("points at each object with %i page(s)", async (pages) => {
    const text = new TextDecoder("latin1").decode(await build(pages))
    const start = Number(text.match(/startxref\n(\d+)/)[1])
    expect(text.slice(start, start + 4)).toBe("xref")

    const offsets = [...text.matchAll(/(\d{10}) 00000 n/g)].map((match) => Number(match[1]))
    expect(offsets).toHaveLength(2 + pages * 3)
    offsets.forEach((offset, i) => expect(text.slice(offset, offset + 8)).toMatch(new RegExp(`^${i + 1} 0 obj`)))
  })

  it.each([1, 3])("opens with %i page(s) of the right size", async (pages) => {
    const task = getDocument({ data: new Uint8Array(await build(pages)), stopAtErrors: true })
    const document = await task.promise
    expect(document.numPages).toBe(pages)
    expect((await document.getPage(pages)).view).toEqual([0, 0, 675, 465])
    await task.destroy()
  })
})
