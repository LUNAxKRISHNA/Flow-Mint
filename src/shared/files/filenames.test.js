import { describe, expect, it } from "vitest"
import { rowFilename, uniqueFilename } from "./filenames"

describe("rowFilename", () => {
  it("uses the chosen column and replaces unsafe characters", () => {
    expect(rowFilename({ ID: "7", Name: "Young, Alice" }, 0, "Name")).toBe("Young__Alice")
  })

  it("numbers rows that have no value", () => {
    expect(rowFilename({ Name: "" }, 4, "Name")).toBe("record_005")
  })

  it("limits the length", () => {
    expect(rowFilename({ Name: "x".repeat(90) }, 0, "Name")).toBe("x".repeat(64))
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
