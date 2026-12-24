import { describe, expect, it } from "vitest"
import { clampToCanvas, fitToCanvas, fitZoom, resizeField, snapToCentre, stepZoom } from "./geometry"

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

describe("resizeField", () => {
  const canvas = { w: 900, h: 600 }
  const field = { x: 100, y: 100, width: 200, height: 50 }

  it("moves the dragged corner and keeps the opposite one", () => {
    expect(resizeField(field, "br", 30, 20, canvas)).toEqual({ x: 100, y: 100, width: 230, height: 70 })
    expect(resizeField(field, "tl", 30, 20, canvas)).toEqual({ x: 130, y: 120, width: 170, height: 30 })
  })

  it("stops at every edge of the canvas", () => {
    expect(resizeField(field, "br", 5000, 5000, canvas)).toEqual({ x: 100, y: 100, width: 800, height: 500 })
    expect(resizeField(field, "tl", -5000, -5000, canvas)).toEqual({ x: 0, y: 0, width: 300, height: 150 })
    expect(resizeField(field, "tr", 5000, -5000, canvas)).toEqual({ x: 100, y: 0, width: 800, height: 150 })
    expect(resizeField(field, "bl", -5000, 5000, canvas)).toEqual({ x: 0, y: 100, width: 300, height: 500 })
  })

  it("keeps a smallest size without moving the opposite corner", () => {
    expect(resizeField(field, "tl", 5000, 5000, canvas)).toEqual({ x: 240, y: 126, width: 60, height: 24 })
    expect(resizeField(field, "br", -5000, -5000, canvas)).toEqual({ x: 100, y: 100, width: 60, height: 24 })
  })

  it("repairs a field that was stretched past the edge before", () => {
    const old = { x: 0, y: 100, width: 1120, height: 50 }
    expect(resizeField(old, "br", 0, 0, canvas)).toEqual({ x: 0, y: 100, width: 900, height: 50 })
  })
})

describe("fitToCanvas", () => {
  it("shrinks and moves a field into a small canvas, and keeps its other values", () => {
    expect(fitToCanvas({ key: "Name", x: 150, y: 150, width: 220, height: 44 }, { w: 180, h: 160 }))
      .toEqual({ key: "Name", x: 0, y: 116, width: 180, height: 44 })
  })
})
