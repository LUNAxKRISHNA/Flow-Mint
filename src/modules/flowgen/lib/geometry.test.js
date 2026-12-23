import { describe, expect, it } from "vitest"
import { clampToCanvas, fitZoom, snapToCentre, stepZoom } from "./geometry"

const canvas = { w: 900, h: 600 }
const size = { width: 200, height: 50 }

describe("clampToCanvas", () => {
  it("keeps the whole field on the canvas", () => {
    expect(clampToCanvas({ x: -5, y: 700 }, size, canvas)).toEqual({ x: 0, y: 550 })
    expect(clampToCanvas({ x: 10, y: 20 }, size, canvas)).toEqual({ x: 10, y: 20 })
  })

  it("starts at the edge when the field is wider than the canvas", () => {
    expect(clampToCanvas({ x: 30, y: 0 }, { width: 1000, height: 50 }, canvas).x).toBe(0)
  })
})

describe("snapToCentre", () => {
  it("snaps each direction on its own", () => {
    expect(snapToCentre({ x: 354, y: 100 }, size, canvas, 6)).toEqual({ x: 350, y: 100, snappedX: true, snappedY: false })
    expect(snapToCentre({ x: 100, y: 270 }, size, canvas, 6)).toEqual({ x: 100, y: 275, snappedX: false, snappedY: true })
  })

  it("leaves fields that are further away", () => {
    expect(snapToCentre({ x: 357, y: 282 }, size, canvas, 6)).toEqual({ x: 357, y: 282, snappedX: false, snappedY: false })
  })
})

describe("fitZoom", () => {
  it("shows the whole width without enlarging it", () => {
    expect(fitZoom(902, 900)).toBe(0.91)
    expect(fitZoom(1600, 900)).toBe(1)
    expect(fitZoom(200, 900)).toBe(0.3)
  })
})

describe("stepZoom", () => {
  it("goes to the next 10%", () => {
    expect(stepZoom(0.91, 1, 0.91)).toBe(1)
    expect(stepZoom(1.1, 1, 0.91)).toBe(1.2)
    expect(stepZoom(0.91, -1, 0.91)).toBe(0.9)
  })

  it("stops at the limits", () => {
    expect(stepZoom(2, 1, 1)).toBe(2)
    expect(stepZoom(0.5, -1, 1)).toBe(0.5)
  })

  it("can go back to a fitting zoom under 50%", () => {
    expect(stepZoom(0.34, -1, 0.34)).toBe(0.34)
    expect(stepZoom(0.4, -1, 0.34)).toBe(0.34)
  })
})
