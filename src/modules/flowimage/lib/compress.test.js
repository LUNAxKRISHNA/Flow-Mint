import { describe, expect, it, vi } from "vitest"
import { encodeWithin, LEAST_QUALITY, nextScale } from "./compress"

const encoder = (most) => vi.fn(async (quality) => ({ size: Math.round(most * quality), quality }))

describe("encodeWithin", () => {
  it("keeps the best quality if it fits", async () => {
    const encode = encoder(1000)
    expect(await encodeWithin(encode, 2000, 0.9)).toMatchObject({ fits: true, blob: { quality: 0.9 } })
    expect(encode).toHaveBeenCalledTimes(1)
  })

  it("comes close to the size without going over", async () => {
    const { blob, fits } = await encodeWithin(encoder(1000), 600, 0.92)
    expect(fits).toBe(true)
    expect(blob.size).toBeLessThanOrEqual(600)
    expect(blob.size).toBeGreaterThan(580)
  })

  it("says when even the lowest quality is too large", async () => {
    expect(await encodeWithin(encoder(1000), 100, 0.92)).toMatchObject({ fits: false, blob: { quality: LEAST_QUALITY } })
    expect(await encodeWithin(encoder(1000), 100, 0.2)).toMatchObject({ fits: false, blob: { quality: 0.2 } })
  })
})

it("shrinks by enough to get there soon", () => {
  let bytes = 5_000_000
  let steps = 0
  while (bytes > 50_000) {
    bytes *= nextScale(bytes, 50_000) ** 2
    steps++
  }
  expect(steps).toBeLessThanOrEqual(3)
})
