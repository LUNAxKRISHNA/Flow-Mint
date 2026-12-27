import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { DEFAULTS, readRemembered, remember, startTask } from "./settings"

describe("startTask", () => {
  it("turns on only the chosen task", () => {
    expect(startTask("resize", {})).toEqual({ ...DEFAULTS, resize: "fit" })
    expect(startTask("compress", {})).toEqual(DEFAULTS)
    expect(startTask("watermark", {}).mark).toBe("text")
  })

  it("uses the choices from last time for that task", () => {
    const last = { resize: "fill", width: 500, shape: "4:5", quality: 60 }
    expect(startTask("resize", last)).toMatchObject({ resize: "fill", width: 500, shape: "original", quality: 60 })
    expect(startTask("crop", last)).toMatchObject({ resize: "none", shape: "4:5" })
  })
})

describe("remembering", () => {
  beforeEach(() => {
    const saved = new Map()
    vi.stubGlobal("localStorage", { getItem: (key) => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) })
  })
  afterEach(() => vi.unstubAllGlobals())

  it("gives the settings back, without the watermark image", () => {
    remember({ ...DEFAULTS, height: null, quality: 55, mark: "image", markImage: { blob: {} } })
    const last = readRemembered()
    expect(last).toMatchObject({ height: null, quality: 55 })
    expect(last).not.toHaveProperty("mark")
    expect(last).not.toHaveProperty("markImage")
  })

  it("ignores damaged and unknown values", () => {
    localStorage.setItem("flowimage-settings", '{"quality":"high","old":1,"percent":70}')
    expect(readRemembered()).toEqual({ percent: 70 })
    localStorage.setItem("flowimage-settings", "{")
    expect(readRemembered()).toEqual({})
  })

  it("works when storage is blocked", () => {
    vi.stubGlobal("localStorage", undefined)
    expect(() => remember(DEFAULTS)).not.toThrow()
    expect(readRemembered()).toEqual({})
  })
})
