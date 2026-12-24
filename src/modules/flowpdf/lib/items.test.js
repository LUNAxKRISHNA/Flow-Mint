import { PDFDocument, PDFName } from "@cantoo/pdf-lib"
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs"
import { describe, expect, it } from "vitest"
import { rect } from "@/shared/qr/path"
import { drawText } from "./drawText"
import { changeItem, copyItem, newItem, placeItem, resizeItem, unplace } from "./items"
import { DEFAULT_SETTINGS, planSheets } from "./sheet"
import { removePaper, strokeBounds } from "./signature"
import { makePdf, openInNode, readTexts, toFile } from "./testPdfs"
import { writeParts } from "./writePages"
import { writeSheets } from "./writeSheets"

const BOX = [0, 0, 300, 500]
const pageOf = (turn = 0, rotate = 0, box = BOX) => ({ box, turn, rotation: (rotate + turn) % 360 })
const wide = { w: 200, h: 100 } // a drawing
const image = (more) => ({ id: "a", kind: "image", image: wide, x: 0, y: 0, turn: 0, w: 60, ...more })

describe("placeItem", () => {
  it("starts in the middle, upright on turned pages too", () => {
    for (const turn of [0, 90, 180, 270]) {
      const page = pageOf(turn)
      const placed = placeItem(newItem(page, { kind: "image", image: wide }), page, wide)
      expect(placed.angle).toBe(0)
      expect([placed.x, placed.y]).toEqual(turn % 180 ? [250, 150] : [150, 250])
    }
  })

  it("turns with its page", () => {
    const item = image({ x: -100, y: -200 }) // near the top left
    const at = (turn) => { const { x, y, angle } = placeItem(item, pageOf(turn), wide); return [x, y, angle] }
    expect(at(0)).toEqual([50, 50, 0])
    expect(at(90)).toEqual([450, 50, 90]) // top right
    expect(at(180)).toEqual([250, 450, 180])
    expect(at(270)).toEqual([50, 250, 270])
  })

  it("is undone by unplace, which stays on the page", () => {
    for (const turn of [0, 90, 180, 270]) {
      const page = pageOf(turn)
      const { x, y } = placeItem(image(unplace({ x: 70, y: 120 }, page)), page, wide)
      expect([x, y]).toEqual([70, 120])
    }
    const page = pageOf()
    expect(placeItem(image(unplace({ x: -50, y: 900 }, page)), page, wide)).toMatchObject({ x: 0, y: 500 })
  })

  it("puts a copy next to the original on turned pages", () => {
    for (const turn of [0, 90, 180, 270]) {
      const page = pageOf(turn)
      const item = newItem(page, { kind: "image", image: wide })
      const [before, after] = [item, copyItem(item, page)].map((one) => placeItem(one, page, wide))
      expect([after.x - before.x, after.y - before.y]).toEqual([12, 12])
      expect(after.id).not.toBe(before.id)
    }
  })
})

describe("changeItem and resizeItem", () => {
  const corner = ({ x, y, w, h, angle }, toX, toY) => {
    const [seenW, seenH] = angle % 180 ? [h, w] : [w, h]
    return [x + (toX * seenW) / 2, y + (toY * seenH) / 2]
  }

  it("keeps the top left corner when a setting changes the size", () => {
    const page = pageOf(90)
    const item = newItem(page, { kind: "image", image: wide })
    const next = changeItem(item, { w: 80 }, page, () => wide)
    const [before, after] = [item, next].map((one) => corner(placeItem(one, page, wide), -1, -1))
    after.forEach((value, i) => expect(value).toBeCloseTo(before[i]))
  })

  it.each([[0, [1, 1], [-1, -1]], [90, [-1, 1], [1, -1]], [0, [-1, -1], [1, 1]]])("keeps the opposite corner at %i degrees", (turn, dragged, fixed) => {
    const page = pageOf()
    const item = image({ turn })
    const placed = placeItem(item, page, wide)
    const { x, y, w } = resizeItem(item, placed, dragged, dragged[0] * 30, dragged[1] * 30)
    expect(w).toBeGreaterThan(item.w)
    const after = placeItem({ ...item, ...unplace({ x, y }, page), w }, page, wide)
    corner(after, ...fixed).forEach((value, i) => expect(value).toBeCloseTo(corner(placed, ...fixed)[i]))
  })

  it("follows the pointer when a flat item is dragged", () => {
    const flat = { w: 1000, h: 80 }
    const item = image({ image: flat, w: 160 })
    const { w } = resizeItem(item, placeItem(item, pageOf(), flat), [1, 1], 80, 40)
    expect(w).toBeGreaterThan(230)
    expect(w).toBeLessThan(250)
  })

  it("never turns an item inside out", () => {
    const item = image()
    expect(resizeItem(item, placeItem(item, pageOf(), wide), [1, 1], -500, -500).w).toBe(8)
  })
})

describe("drawText", () => {
  const measure = (text) => text.length // every letter is as wide as the text is high
  const linesOf = (text, wrap) => {
    const lines = []
    const drawing = drawText({ text, wrap, align: "left", color: "#000000" }, measure, (line) => { lines.push(line); return { commands: [], left: 0 } })
    return { lines, ...drawing }
  }

  it("breaks lines between words, and only then inside of them", () => {
    expect(linesOf("one two three", 8).lines).toEqual(["one two", "three"])
    expect(linesOf("abcdefghij k", 4).lines).toEqual(["abcd", "efgh", "ij k"])
    expect(linesOf("a\n\nb", 8)).toMatchObject({ lines: ["a", "b"], h: 375 })
  })

  it("aligns lines inside of the widest one", () => {
    const at = (align) => drawText({ text: "four\nab", wrap: 9, align, color: "#000000" }, measure, () => ({ commands: rect(0, 0, 1, 1), left: 0 })).commands[5][1]
    expect([at("left"), at("center"), at("right")]).toEqual([0, 100, 200])
  })
})

/** Where the shape of every item ends up, in pt from the top left as people see the page. */
async function shapesOf(bytes) {
  const doc = await openInNode(toFile("x.pdf", bytes))
  const pages = []
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n)
    const viewport = page.getViewport({ scale: 1 })
    const { fnArray, argsArray } = await page.getOperatorList()
    const { save, restore, transform, paintFormXObjectBegin, paintFormXObjectEnd, constructPath, eoFill } = pdfjs.OPS
    let matrix = viewport.transform
    const stack = []
    const shapes = []
    fnArray.forEach((fn, i) => {
      if (fn === save || fn === paintFormXObjectBegin) stack.push(matrix)
      if (fn === paintFormXObjectBegin && argsArray[i][0]) matrix = pdfjs.Util.transform(matrix, argsArray[i][0])
      if (fn === restore || fn === paintFormXObjectEnd) matrix = stack.pop()
      if (fn === transform) matrix = pdfjs.Util.transform(matrix, argsArray[i])
      if (fn === constructPath && argsArray[i][0] === eoFill) {
        const [left, top, right, bottom] = argsArray[i][2]
        const [a, b, c, d, e, f] = matrix
        const to = (x, y) => [a * x + c * y + e, b * x + d * y + f].map(Math.round)
        shapes.push([to(left, top), to(right, bottom)])
      }
    })
    pages.push(shapes)
  }
  await doc.loadingTask.destroy()
  return pages
}

describe("items in the export", () => {
  const drawing = { w: 200, h: 100, room: 100, color: "#ff0000", commands: rect(0, 0, 200, 100) }
  const item = image({ x: -100, y: -200, w: 60 })
  const shown = (page) => ({ file: 0, index: 0, ...page, items: [placeItem(item, page, drawing)] })
  const write = async (pages, bytes) => {
    let result
    await writeParts([pages.map((_, i) => i)], pages, [{ name: "a.pdf", blob: toFile("a.pdf", bytes), pageCount: 1 }], (written) => { result = written })
    return result
  }

  it("go where the editor shows them, on turned and cropped pages", async () => {
    // From the corner that was the top left of the item, to the other one
    const expected = { 0: [[20, 35], [80, 65]], 90: [[465, 20], [435, 80]], 180: [[280, 465], [220, 435]], 270: [[35, 280], [65, 220]] }
    for (const turn of [0, 90, 180, 270]) {
      expect(await shapesOf(await write([shown(pageOf(turn))], await makePdf("a", 1)))).toEqual([[expected[turn]]])
    }
    const crop = [50, 60, 350, 560]
    const bytes = await makePdf("a", 1, { size: [400, 600], crop: [50, 60, 300, 500] })
    expect(await shapesOf(await write([shown(pageOf(0, 0, crop))], bytes))).toEqual([[expected[0]]])
  })

  it("are not moved by what the page itself draws", async () => {
    const bytes = await makePdf("a", 1, {
      edit: (doc) => {
        const stream = doc.context.register(doc.context.flateStream("0.5 0 0 0.5 40 40 cm")) // never undone
        doc.getPage(0).node.set(PDFName.of("Contents"), doc.context.obj([stream]))
      },
    })
    expect(await shapesOf(await write([shown(pageOf())], bytes))).toEqual([[[[20, 35], [80, 65]]]])
  })

  it("shrink with their page on a print sheet, and the text of the page stays", async () => {
    const pages = [shown(pageOf()), shown(pageOf(90))]
    const plan = planSheets(pages, { ...DEFAULT_SETTINGS, perSheet: 2 })
    const written = await writeSheets(plan, pages, [{ name: "a.pdf", blob: toFile("a.pdf", await makePdf("a", 1)), pageCount: 1 }])
    const [shapes] = await shapesOf(written)
    const [first] = plan.sheets[0]
    const scale = first.w / 300
    expect(shapes).toHaveLength(2)
    expect(shapes[0]).toEqual([[first.x + 20 * scale, first.y + 35 * scale].map(Math.round), [first.x + 80 * scale, first.y + 65 * scale].map(Math.round)])
    expect((await readTexts(toFile("x.pdf", written)))[0].texts.map(({ str }) => str)).toEqual(["a-1", "a-1"])
  })

  it("store the same drawing once", async () => {
    const pages = Array.from({ length: 3 }, () => shown(pageOf()))
    const doc = await PDFDocument.load(await write(pages, await makePdf("a", 1)))
    const forms = doc.context.enumerateIndirectObjects().filter(([, object]) => object.dict?.get(PDFName.of("Subtype")) === PDFName.of("Form"))
    expect(forms).toHaveLength(1)
  })
})

describe("signature", () => {
  it("keeps the ink and removes grey paper", () => {
    const [w, h] = [20, 10]
    const data = new Uint8ClampedArray(w * h * 4)
    for (let i = 0; i < w * h; i++) data.set(i % 7 ? [180, 178, 170, 255] : [172, 170, 165, 255], i * 4)
    for (const x of [5, 6, 7]) data.set([20, 30, 90, 255], (4 * w + x) * 4)
    expect(removePaper(data, w, h)).toEqual({ x: 5, y: 4, w: 3, h: 1 })
    expect(data[3]).toBe(0)
    expect([...data.slice((4 * w + 5) * 4, (4 * w + 6) * 4)]).toEqual([20, 30, 90, 255])
    expect(removePaper(new Uint8ClampedArray(w * h * 4).fill(255), w, h)).toBeNull()
  })

  it("covers all lines and stays inside of the pad", () => {
    expect(strokeBounds([[[2, 50], [100, 60]], [[90, 179]]])).toEqual({ x: 0, y: 46, w: 104, h: 134 })
  })
})
