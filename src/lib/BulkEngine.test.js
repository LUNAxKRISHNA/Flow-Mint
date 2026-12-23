import { describe, expect, it } from "vitest"
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs"
import { fittedFontSize, jpegToPdf, rowFilename, uniqueFilename } from "./BulkEngine"

describe("rowFilename", () => {
  it("uses the chosen column and replaces unsafe characters", () => {
    expect(rowFilename({ ID: "7", Name: "Young, Alice" }, 0, "pdf", "Name")).toBe("Young__Alice.pdf")
  })

  it("numbers rows that have no value", () => {
    expect(rowFilename({ Name: "" }, 4, "png", "Name")).toBe("record_005.png")
  })

  it("limits the length", () => {
    expect(rowFilename({ Name: "x".repeat(90) }, 0, "pdf", "Name")).toBe("x".repeat(64) + ".pdf")
  })
})

describe("fittedFontSize", () => {
  const field = { width: 216, fontSize: 40, shrinkToFit: true } // 200 px inside the padding

  it("shrinks only text that is too wide", () => {
    expect(fittedFontSize(field, 200)).toBe(40)
    expect(fittedFontSize(field, 400)).toBe(20)
  })

  it("leaves fields without the setting alone, including those from older projects", () => {
    expect(fittedFontSize({ ...field, shrinkToFit: false }, 400)).toBe(40)
    expect(fittedFontSize({ width: 216, fontSize: 40 }, 400)).toBe(40)
  })
})

describe("uniqueFilename", () => {
  const all = (names) => {
    const taken = new Set()
    return names.map((name) => uniqueFilename(name, taken))
  }

  it("numbers repeated names, ignoring case", () => {
    expect(all(["Al.pdf", "al.pdf", "Bo.pdf", "Al.pdf"])).toEqual(["Al.pdf", "al_2.pdf", "Bo.pdf", "Al_3.pdf"])
  })

  it("does not clash with names that already end in a number", () => {
    expect(all(["A.pdf", "A.pdf", "A_2.pdf"])).toEqual(["A.pdf", "A_2.pdf", "A_2_2.pdf"])
  })
})

describe("jpegToPdf", () => {
  const pdf = jpegToPdf(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), { w: 1800, h: 1240 }, { w: 675, h: 465 })
  const text = new TextDecoder("latin1").decode(pdf)

  it("writes a cross-reference table that points at each object", () => {
    const start = Number(text.match(/startxref\n(\d+)/)[1])
    expect(text.slice(start, start + 4)).toBe("xref")

    const offsets = [...text.matchAll(/(\d{10}) 00000 n/g)].map((match) => Number(match[1]))
    expect(offsets).toHaveLength(5)
    offsets.forEach((offset, i) => expect(text.slice(offset, offset + 7)).toBe(`${i + 1} 0 obj`))
  })

  it("opens as one page of the right size", async () => {
    const task = getDocument({ data: pdf.slice(), stopAtErrors: true })
    const document = await task.promise
    expect(document.numPages).toBe(1)
    expect((await document.getPage(1)).view).toEqual([0, 0, 675, 465])
    await task.destroy()
  })
})
