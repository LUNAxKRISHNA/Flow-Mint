import { PDFDocument, PDFName, PDFString } from "@cantoo/pdf-lib"
import { describe, expect, it } from "vitest"
import { makePdf, openInNode, readTexts, toFile } from "./testPdfs"
import { writeParts } from "./writePages"

const source = (name, bytes, pageCount) => ({ name, blob: new Blob([bytes]), pageCount })

async function write(parts, pages, files) {
  const results = []
  await writeParts(parts, pages, files, (bytes) => results.push(bytes))
  return results
}
const read = async (bytes) => {
  const doc = await openInNode(toFile("x.pdf", bytes))
  const pages = await Promise.all(Array.from({ length: doc.numPages }, async (_, i) => {
    const page = await doc.getPage(i + 1)
    return { text: (await page.getTextContent()).items.map(({ str }) => str).join(" ").trim(), view: page.view, rotate: page.rotate, links: await page.getAnnotations() }
  }))
  return pages
}

describe("writeParts", () => {
  it("joins pages of several files in the chosen order, size, and direction", async () => {
    const files = [
      source("a.pdf", await makePdf("A", 3), 3),
      source("b.pdf", await makePdf("B", 2, { size: [700, 400], turn: 90, crop: [80, 100, 300, 200] }), 2),
    ]
    const pages = [[1, 1, 180], [0, 2, 0], [0, 0, 270], [1, 0, 90]].map(([file, index, rotation]) => ({ file, index, rotation }))
    const [merged] = await write([[0, 1, 2, 3]], pages, files)
    const result = await read(merged)
    expect(result.map(({ text, rotate }) => [text, rotate])).toEqual([["B-2", 180], ["A-3", 0], ["A-1", 270], ["B-1", 90]])
    expect(result[0].view).toEqual([80, 100, 380, 300])
    expect(result[1].view).toEqual([0, 0, 300, 500])
  })

  it("adds at most 10% to the size of the sources", async () => {
    const files = [source("a.pdf", await makePdf("A", 60), 60), source("b.pdf", await makePdf("B", 60), 60)]
    const pages = files.flatMap((_, file) => Array.from({ length: 60 }, (__, index) => ({ file, index, rotation: 0 })))
    const [merged] = await write([pages.map((_, i) => i)], pages, files)
    expect(merged.length).toBeLessThan((files[0].blob.size + files[1].blob.size) * 1.1)
  })

  /** Page 1 links to page 3 and to a website. */
  const withLinks = () => makePdf("Secret", 3, {
    edit: (doc) => {
      const link = (action) => doc.context.register(doc.context.obj({ Type: "Annot", Subtype: "Link", Rect: [0, 0, 50, 50], ...action }))
      doc.getPage(0).node.set(PDFName.of("Annots"), doc.context.obj([
        link({ Dest: [doc.getPage(2).ref, "Fit"] }),
        link({ A: { S: "URI", URI: PDFString.of("https://example.com/") } }),
      ]))
    },
  })
  const three = [0, 1, 2].map((index) => ({ file: 0, index, rotation: 0 }))

  it("never hides other pages in a split file", async () => {
    const files = [source("s.pdf", await withLinks(), 3)]
    const results = await write([[0], [1], [2], [0, 2]], three, files)
    expect((await Promise.all(results.map(read))).map((pages) => pages.map(({ text }) => text)))
      .toEqual([["Secret-1"], ["Secret-2"], ["Secret-3"], ["Secret-1", "Secret-3"]])
    for (const [i, count] of [1, 1, 1, 2].entries()) {
      const { context } = await PDFDocument.load(results[i])
      const objects = context.enumerateIndirectObjects().map(([, object]) => object)
      expect(objects.filter((object) => object.get?.(PDFName.of("Type")) === PDFName.of("Page"))).toHaveLength(count)
      expect(objects.filter((object) => object.contents && !object.dict.get(PDFName.of("Type")))).toHaveLength(count)
    }
  })

  it("keeps links to websites, and links between pages that stay together", async () => {
    const [merged] = await write([[2, 0]], three, [source("s.pdf", await withLinks(), 3)])
    const doc = await openInNode(toFile("x.pdf", merged))
    const links = await (await doc.getPage(2)).getAnnotations()
    expect(links.map(({ url }) => url)).toContain("https://example.com/")
    const inside = links.find(({ dest }) => dest)
    expect(await doc.getPageIndex(inside.dest[0])).toBe(0)
  })

  it("makes filled-in fields part of the page, also when two files use the same names", async () => {
    const form = (value) => makePdf("Form", 1, {
      edit: (doc) => {
        const field = doc.getForm().createTextField("name")
        field.setText(value)
        field.addToPage(doc.getPage(0), { x: 40, y: 400, width: 200, height: 24 })
      },
    })
    const files = [source("a.pdf", await form("First"), 1), source("b.pdf", await form("Second"), 1)]
    const [merged] = await write([[0, 1]], [{ file: 0, index: 0, rotation: 0 }, { file: 1, index: 0, rotation: 0 }], files)
    const result = await read(merged)
    expect(result[0].text).toMatch(/First/)
    expect(result[1].text).toMatch(/Second/)
    expect(result.flatMap(({ links }) => links)).toEqual([])
    const [first] = await readTexts(toFile("x.pdf", merged))
    const { x, y } = first.texts.find(({ str }) => str === "First")
    expect(x).toBeGreaterThan(39)
    expect(y).toBeGreaterThan(500 - 424)
    expect(y).toBeLessThan(500 - 400)
  })

  it("copies blank pages, and names the file and page when one cannot be copied", async () => {
    const blank = await makePdf("A", 1, { edit: (doc) => { doc.addPage([200, 100]) } })
    const pages = [{ file: 0, index: 1, rotation: 0 }]
    expect((await read((await write([[0]], pages, [source("a.pdf", blank, 2)]))[0]))[0].view).toEqual([0, 0, 200, 100])
    await expect(write([[0]], [{ file: 0, index: 0, rotation: 0 }], [source("odd.pdf", "nothing", 1)])).rejects.toThrow(/Page 1 of “odd.pdf”/)
  })
})
