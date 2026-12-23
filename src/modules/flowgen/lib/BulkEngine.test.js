import { describe, expect, it } from "vitest"
import { fittedFontSize } from "./BulkEngine"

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
