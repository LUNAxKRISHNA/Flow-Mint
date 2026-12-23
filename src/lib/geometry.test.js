import { describe, expect, it } from "vitest"
import { clampToCanvas, snapToCentre } from "./geometry"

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
