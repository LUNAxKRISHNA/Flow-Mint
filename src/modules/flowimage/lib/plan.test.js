import { describe, expect, it } from "vitest"
import { isCropped, moveFocus, NO_EDIT, planImage, SHAPES } from "./plan"
import { DEFAULTS } from "./settings"

const photo = { w: 4000, h: 3000 }
const plan = (settings, image = photo, edit = {}) => planImage(image, { ...NO_EDIT, ...edit }, { ...DEFAULTS, ...settings })
const size = (...args) => { const { w, h } = plan(...args); return [w, h] }

describe("planImage", () => {
  it("leaves an image as it is by default", () => {
    expect(plan({})).toMatchObject({ w: 4000, h: 3000, crop: { x: 0, y: 0, w: 4000, h: 3000 }, isReduced: false })
    expect(isCropped(plan({}))).toBe(false)
  })

  it("fits within a width, a height, or both", () => {
    expect(size({ resize: "fit", width: 1600, height: 1600 })).toEqual([1600, 1200])
    expect(size({ resize: "fit", width: 1600, height: 600 })).toEqual([800, 600])
    expect(size({ resize: "fit", width: 1000, height: null })).toEqual([1000, 750])
    expect(size({ resize: "fit", width: null, height: null })).toEqual([4000, 3000])
  })

  it("enlarges only when asked", () => {
    expect(size({ resize: "fit", width: 8000, height: null })).toEqual([4000, 3000])
    expect(size({ resize: "fit", width: 8000, height: null, enlarge: true })).toEqual([8000, 6000])
    expect(size({ resize: "percent", percent: 25 })).toEqual([1000, 750])
  })

  it("fills an exact size, whatever the shape of the image", () => {
    for (const image of [photo, { w: 3000, h: 4000 }, { w: 5000, h: 1301 }, { w: 1333, h: 1999 }]) {
      expect(size({ resize: "fill", width: 1080, height: 1080 }, image)).toEqual([1080, 1080])
    }
    const small = { resize: "fill", width: 1080, height: 1350 }
    expect(plan(small, { w: 800, h: 800 })).toMatchObject({ w: 640, h: 800, isSmaller: true })
    expect(plan({ ...small, enlarge: true }, { w: 800, h: 800 })).toMatchObject({ w: 1080, h: 1350, isSmaller: false })
  })

  it("never stretches: the shape is off by 1 px or less", () => {
    for (const shape of Object.keys(SHAPES)) {
      for (const width of [97, 640, 1601]) {
        const { crop, w, h } = plan({ shape, resize: "fit", width, height: null }, { w: 3217, h: 2411 })
        expect(Math.abs(h - (w * crop.h) / crop.w)).toBeLessThanOrEqual(1)
      }
    }
  })

  it("crops where the focus is, and stays inside", () => {
    expect(plan({ shape: "1:1" }).crop).toEqual({ x: 500, y: 0, w: 3000, h: 3000 })
    expect(plan({ shape: "1:1" }, photo, { focus: { x: 1, y: 0 } }).crop).toEqual({ x: 1000, y: 0, w: 3000, h: 3000 })
  })

  it("turns before it crops", () => {
    const turned = plan({ shape: "16:9" }, photo, { turn: 90 })
    expect(turned.seen).toEqual({ w: 3000, h: 4000 })
    expect(turned.crop.w).toBe(3000)
    expect(turned.crop.h).toBeCloseTo(1687.5)
  })

  it("keeps the result within what browsers can draw", () => {
    const { w, h, isReduced } = plan({ resize: "percent", percent: 400 }, { w: 6000, h: 4000 })
    expect(isReduced).toBe(true)
    expect(w * h).toBeLessThanOrEqual(64_100_000)
    expect(size({ resize: "percent", percent: 1 }, { w: 30, h: 2000 })).toEqual([1, 20])
  })
})

it("moves the crop, but not out of the image", () => {
  const square = plan({ shape: "1:1" })
  expect(moveFocus(square, 250, 40)).toEqual({ x: 0.75, y: 0.5 })
  expect(moveFocus(square, -9999, 0)).toEqual({ x: 0, y: 0.5 })
})
