import { PDFDocument, PDFName, PDFRawStream, decodePDFRawStream } from "@cantoo/pdf-lib"
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs"
import { describe, expect, it } from "vitest"
import { rect } from "@/shared/qr/path"
import { planSheets, DEFAULT_SETTINGS } from "./sheet"
import { makePdf, openInNode, readTexts, toFile } from "./testPdfs"
import { chooseTask, DEFAULT_MARK, placeMark, readMark } from "@/shared/watermark/watermark"
import { writeParts } from "./writePages"
import { writeSheets } from "./writeSheets"

const outline = () => ({ commands: rect(2, -1, 4, 1) }) // a bar, four times as wide as high
const bar = (settings) => readMark({ ...DEFAULT_MARK, mark: "text", ...settings }, outline)

describe("readMark", () => {
  it("measures what is drawn, and gives nothing for empty text", () => {
    expect(bar()).toMatchObject({ w: 400, h: 100, opacity: 0.25 })
    expect(bar().commands[0]).toEqual(["M", 0, 0])
    expect(bar({ markText: "  " })).toBeNull()
    expect(bar({ mark: "none" })).toBeNull()
    expect(bar({ mark: "image" })).toBeNull()
  })
})

describe("chooseTask", () => {
  const settings = { make: "merge", ...DEFAULT_MARK }

  it("starts with a watermark, and takes it away again if it was not changed", () => {
    const chosen = { ...settings, ...chooseTask(settings, "watermark") }
    expect(chosen.mark).toBe("text")
    expect(chooseTask(chosen, "merge")).toEqual({ make: "merge", mark: "none" })
    expect(chooseTask({ ...chosen, markText: "Draft" }, "merge").mark).toBe("text")
  })

  it("keeps a watermark that was added elsewhere", () => {
    const own = { ...settings, mark: "text" }
    expect(chooseTask(own, "split").mark).toBe("text")
    expect(chooseTask({ ...own, mark: "image" }, "watermark").mark).toBe("image")
  })
})

describe("placeMark", () => {
  it.each([0, 45, 90, -30])("stays on the page at %i degrees", (angle) => {
    const page = { w: 300, h: 500 }
    for (const place of ["top", "middle", "bottom"]) {
      const mark = bar({ markAngle: angle, markSize: 100, markPlace: place })
      const { x, y, scale } = placeMark(mark, page)
      const turn = Math.abs((angle * Math.PI) / 180)
      const halfW = (scale * (400 * Math.cos(turn) + 100 * Math.sin(turn))) / 2
      const halfH = (scale * (400 * Math.sin(turn) + 100 * Math.cos(turn))) / 2
      expect(Math.min(x - halfW, page.w - x - halfW, y - halfH, page.h - y - halfH)).toBeGreaterThan(11.9)
    }
  })
})

/** Where the corners of the watermark end up, in pt from the top left as people see the page. */
async function markCorners(bytes) {
  const doc = await openInNode(toFile("x.pdf", bytes))
  const result = []
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n)
    const viewport = page.getViewport({ scale: 1 })
    const { fnArray, argsArray } = await page.getOperatorList()
    const marks = []
    const stack = []
    let matrix = [1, 0, 0, 1, 0, 0]
    fnArray.forEach((fn, i) => {
      const args = argsArray[i]
      if (fn === pdfjs.OPS.save) stack.push(matrix)
      if (fn === pdfjs.OPS.restore) matrix = stack.pop()
      if (fn === pdfjs.OPS.transform) matrix = pdfjs.Util.transform(matrix, args)
      if (fn === pdfjs.OPS.paintFormXObjectBegin) {
        stack.push(matrix)
        if (args[0]) matrix = pdfjs.Util.transform(matrix, args[0])
        const [left, top, right, bottom] = args[1] ?? []
        if (right === 400 && bottom === 100) {
          marks.push([[left, top], [right, top]].map(([x, y]) => {
            const point = [x, y]
            pdfjs.Util.applyTransform(point, matrix)
            return viewport.convertToViewportPoint(...point).map(Math.round)
          }))
        }
      }
      if (fn === pdfjs.OPS.paintFormXObjectEnd) matrix = stack.pop()
    })
    result.push(marks)
  }
  return result
}

/** The same corners, as the preview shows them. */
const expected = (mark, place) => {
  const { x, y, scale } = placeMark(mark, place)
  const turn = (mark.angle * Math.PI) / 180
  return [[-200, -50], [200, -50]].map(([u, v]) => [
    Math.round(place.x + x + scale * (u * Math.cos(turn) + v * Math.sin(turn))),
    Math.round(place.y + y + scale * (-u * Math.sin(turn) + v * Math.cos(turn))),
  ])
}

describe("watermarks in the export", () => {
  const write = async (pages, bytes, options) => {
    let result
    await writeParts([pages.map((_, i) => i)], pages, [{ name: "a.pdf", blob: new Blob([bytes]), pageCount: pages.length }], (part) => { result = part }, options)
    return result
  }

  it("matches the preview on turned and cropped pages", async () => {
    const mark = bar({ markPlace: "top", markAngle: 30, markSize: 60 })
    const bytes = await makePdf("A", 4, { crop: [50, 100, 200, 300] })
    const pages = [0, 90, 180, 270].map((rotation, index) => ({ file: 0, index, rotation, box: [50, 100, 250, 400] }))
    const corners = await markCorners(await write(pages, bytes, { mark }))
    pages.forEach(({ rotation }, i) => {
      const size = rotation % 180 ? { w: 300, h: 200 } : { w: 200, h: 300 }
      expect(corners[i]).toEqual([expected(mark, { x: 0, y: 0, ...size })])
    })
  })

  it("is on every page of a print sheet, where the preview shows it", async () => {
    const mark = bar({ markPlace: "bottom", markAngle: 0 })
    const pages = [0, 90, 0].map((rotation, index) => ({ file: 0, index, rotation, box: [0, 0, 300, 500] }))
    const plan = planSheets(pages, DEFAULT_SETTINGS)
    const bytes = await writeSheets(plan, pages, [{ name: "a.pdf", blob: new Blob([await makePdf("A", 3)]), pageCount: 3 }], { mark })
    expect(await markCorners(bytes)).toEqual([plan.sheets[0].map((place) => expected(mark, place))])
  })

  it("is drawn once per page when pages share their contents, and keeps the text", async () => {
    const mark = bar()
    const bytes = await makePdf("A", 2, {
      edit: async (doc) => {
        await doc.flush()
        const contents = doc.context.register(doc.getPage(0).node.normalizedEntries().Contents)
        doc.getPages().forEach((page) => page.node.set(PDFName.of("Contents"), contents))
      },
    })
    const pages = [0, 1].map((index) => ({ file: 0, index, rotation: 0, box: [0, 0, 300, 500] }))
    const result = await write(pages, bytes, { mark })
    expect((await markCorners(result)).map((marks) => marks.length)).toEqual([1, 1])
    expect((await readTexts(toFile("x.pdf", result))).map(({ texts }) => texts[0].str)).toEqual(["A-1", "A-1"])
    const { context } = await PDFDocument.load(result)
    const drawings = context.enumerateIndirectObjects().filter(([, object]) => object instanceof PDFRawStream && new TextDecoder().decode(decodePDFRawStream(object).decode()).startsWith("/See gs"))
    expect(drawings).toHaveLength(1)
  })

  it("locks every kind of export with the new password", async () => {
    const pages = [{ file: 0, index: 0, rotation: 0, box: [0, 0, 300, 500] }]
    const bytes = await makePdf("A", 1)
    const files = [{ name: "a.pdf", blob: new Blob([bytes]), pageCount: 1 }]
    const password = "nová पासवर्ड"
    for (const result of [
      await write(pages, bytes, { password, mark: bar() }),
      await writeSheets(planSheets(pages, DEFAULT_SETTINGS), pages, files, { password, mark: bar() }),
    ]) {
      await expect(openInNode(toFile("x.pdf", result))).rejects.toMatchObject({ reason: "locked" })
      const doc = await pdfjs.getDocument({ data: result.slice(), password, verbosity: 0 }).promise
      expect((await (await doc.getPage(1)).getTextContent()).items[0].str).toBe("A-1")
    }
  })
})
