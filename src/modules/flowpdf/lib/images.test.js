import { expect, it } from "vitest"
import { imageSize } from "./images"

const A4 = [0, 0, 595.28, 841.89]

it("gives a page the pixels it is asked for, as people see it", () => {
  expect(imageSize({ box: A4, rotation: 0 }, 150)).toMatchObject({ w: 1240, h: 1754, isReduced: false })
  expect(imageSize({ box: A4, rotation: 90 }, 300)).toMatchObject({ w: 3508, h: 2480, isReduced: false })
  expect(imageSize({ box: [50, 100, 122, 172], rotation: 0 }, 72)).toMatchObject({ w: 72, h: 72, scale: 1 })
})

it("keeps very large pages within what every browser can draw", () => {
  const { w, h, isReduced } = imageSize({ box: [0, 0, 2384, 3370], rotation: 0 }, 300) // A0
  expect(isReduced).toBe(true)
  expect(w * h).toBeLessThan(16_777_216)
  expect(w / h).toBeCloseTo(2384 / 3370, 3)
})
