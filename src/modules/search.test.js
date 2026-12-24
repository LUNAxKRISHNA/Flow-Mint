import { describe, expect, it } from "vitest"
import { TOOLS } from "./registry"
import { findTools } from "./search"

const names = (...args) => findTools(TOOLS, ...args).map((tool) => tool.id)

describe("findTools", () => {
  it.each([
    ["certificate", "flowgen"], ["badge", "flowgen"], ["qr", "flowcode"], ["wifi", "flowcode"],
    ["merge pdf", "flowpdf"], ["compress pdf", "flowpdf"], ["split", "flowpdf"], ["duplicates", "flowsheet"], ["clean list", "flowsheet"],
    ["resize", "flowimage"], ["Crop photo", "flowimage"],
  ])("finds the tool for %s", (query, id) => {
    expect(names(query)[0]).toBe(id)
  })

  it("finds every tool that fits", () => {
    expect(names("compress photo")).toEqual(["flowpdf", "flowimage"])
  })

  it("filters by category and accepts an empty search", () => {
    expect(names("")).toHaveLength(TOOLS.length)
    expect(names("", "Create")).toEqual(["flowgen", "flowcode"])
    expect(names("resize", "Create")).toEqual([])
  })
})

it("gives every tool its own id and number", () => {
  expect(new Set(TOOLS.map((tool) => tool.id)).size).toBe(TOOLS.length)
  expect(new Set(TOOLS.map((tool) => tool.number)).size).toBe(TOOLS.length)
})
