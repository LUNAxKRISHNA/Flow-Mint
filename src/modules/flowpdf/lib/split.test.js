import { describe, expect, it } from "vitest"
import { DEFAULT_SPLIT, pagesByFile, partName, splitPages } from "./split"

const split = (count, settings) => splitPages(count, { ...DEFAULT_SPLIT, ...settings })
const ranges = (text, count = 8) => split(count, { splitBy: "ranges", ranges: text })

describe("splitPages", () => {
  it("makes a file for every page, or for every so many", () => {
    expect(split(3).parts).toEqual([[0], [1], [2]])
    expect(split(5, { splitBy: "every", every: 2 }).parts).toEqual([[0, 1], [2, 3], [4]])
    expect(split(2, { splitBy: "every", every: 9 }).parts).toEqual([[0, 1]])
    expect(split(0)).toEqual({ parts: [], error: null, unused: 0 })
  })

  it("reads ranges the way people type them", () => {
    expect(ranges("1-3, 4-6")).toEqual({ parts: [[0, 1, 2], [3, 4, 5]], error: null, unused: 2 })
    expect(ranges(" 2 – 3 ;8,, 7-").parts).toEqual([[1, 2], [7], [6, 7]])
    expect(ranges("1-8, 1").unused).toBe(0)
  })

  it.each([["", /such as 1-3/], ["a", /“a” is not/], ["1-2-3", /is not/], ["-3", /is not/], ["0", /does not fit/], ["7-9", /8 pages/], ["9-", /8 pages/], ["5-2", /Type 2-5/]])(
    "explains what is wrong with “%s”", (text, message) => {
      expect(ranges(text).parts).toEqual([])
      expect(ranges(text).error).toMatch(message)
    }
  )
})

it("names files so that they sort in order", () => {
  expect(partName("notes", [2], 120)).toBe("notes-page-003")
  expect(partName("notes", [3, 4, 5], 9)).toBe("notes-pages-4-6")
})

it("keeps the pages of each file together, in the order of the list", () => {
  const pages = ["a", "b", "a", "c", "b"].map((fileId) => ({ fileId }))
  expect(pagesByFile(pages)).toEqual([[0, 2], [1, 4], [3]])
  expect(pagesByFile([])).toEqual([])
})
