import { describe, expect, it } from "vitest"
import { fittedFontSize, rowFilename, uniqueFilename } from "./BulkEngine"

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
