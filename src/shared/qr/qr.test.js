import jsQR from "jsqr"
import { describe, expect, it } from "vitest"
import { ContentError, LEVELS, fitsInCode, makeCode } from "./code"
import { CORNER_SHAPES, DEFAULT_DESIGN, DOT_SHAPES, checkDesign, logoBox } from "./design"
import { drawCode } from "./drawing"
import { layers, toSvg } from "./output"
import { outlineCells } from "./path"
import { traceOutline } from "./trace"

/** Points along every shape, with curves as short lines. */
function flatten(commands) {
  const loops = []
  let loop
  for (const [op, ...v] of commands) {
    if (op === "M") loops.push((loop = [v]))
    else if (op === "L") loop.push(v)
    else if (op === "C") {
      const [x0, y0] = loop.at(-1)
      for (let i = 1; i <= 6; i++) {
        const t = i / 6
        const u = 1 - t
        loop.push([0, 1].map((k) => u ** 3 * [x0, y0][k] + 3 * u * u * t * v[k] + 3 * u * t * t * v[k + 2] + t ** 3 * v[k + 4]))
      }
    }
  }
  return loops
}

/** Fill shapes with the even-odd rule, as a browser does, to read them back without one. */
function rasterize(drawing) {
  const { width, height } = drawing
  const pixels = new Uint8ClampedArray(width * height * 4).fill(255)
  for (const { commands, color } of layers(drawing)) {
    const rgb = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16))
    const crossings = Array.from({ length: height }, () => [])
    for (const loop of flatten(commands)) {
      loop.forEach(([x1, y1], i) => {
        const [x2, y2] = loop[(i + 1) % loop.length]
        const [top, bottom] = [Math.min(y1, y2), Math.max(y1, y2)]
        for (let y = Math.max(0, Math.ceil(top - 0.5)); y + 0.5 < bottom && y < height; y++) {
          crossings[y].push(x1 + ((y + 0.5 - y1) * (x2 - x1)) / (y2 - y1))
        }
      })
    }
    crossings.forEach((xs, y) => {
      xs.sort((a, b) => a - b)
      for (let i = 0; i + 1 < xs.length; i += 2) {
        for (let x = Math.max(0, Math.ceil(xs[i] - 0.5)); x + 0.5 < xs[i + 1] && x < width; x++) pixels.set(rgb, (y * width + x) * 4)
      }
    })
  }
  return pixels
}

const design = (changes) => ({ ...DEFAULT_DESIGN, width: 400, ...changes })
const read = (text, changes, options) => {
  const drawing = drawCode(text, design(changes), options)
  const result = jsQR(rasterize(drawing), drawing.width, drawing.height, { inversionAttempts: "dontInvert" })
  return result && new TextDecoder().decode(new Uint8Array(result.binaryData))
}
const logo = { src: "data:,", w: 100, h: 100 }

describe("reading codes back", () => {
  const samples = [
    "https://k-flowmint.vercel.app/tools?a=1&b=two", "आरव मेहता", "山田 太郎", "مرحبا بالعالم", "Zoë & Álvarez 🎉👩‍🎓", "0123456789", "LINE 1\nLINE 2",
  ]

  it("returns the exact text of 500 rows", { timeout: 60_000 }, () => {
    const rows = Array.from({ length: 500 }, (_, i) => `${samples[i % samples.length]} #${i}`)
    expect(rows.filter((text) => read(text, { width: 200 }) !== text)).toEqual([])
  })

  const shapes = Object.keys(DOT_SHAPES).flatMap((dots) => Object.keys(CORNER_SHAPES).map((corners) => [dots, corners]))
  it.each(shapes)("works with %s dots and %s corners, with and without a logo", (dots, corners) => {
    expect(read(samples[0], { dots, corners })).toBe(samples[0])
    expect(read(samples[0], { dots, corners, logo, level: "H" })).toBe(samples[0])
  })

  it("works for every level and with a caption below", () => {
    for (const level of Object.keys(LEVELS)) expect(read(samples[4], { level })).toBe(samples[4])
    expect(read(samples[0], {}, { hasCaption: true })).toBe(samples[0])
  })
})

describe("length", () => {
  it.each(Object.entries(LEVELS))("holds the longest content at level %s and refuses one byte more", (level, { longest }) => {
    expect(makeCode("a".repeat(longest), level).size).toBe(177)
    expect(() => makeCode("a".repeat(longest + 1), level)).toThrow(ContentError)
    expect(() => makeCode("a".repeat(longest + 1), level)).toThrow(`${longest + 1} bytes, and the most is ${longest}`)
    expect(fitsInCode("a".repeat(longest), level)).toBe(true)
    expect(fitsInCode("a".repeat(longest + 1), level)).toBe(false)
  })

  it("counts bytes, and allows more digits", () => {
    expect(fitsInCode("é".repeat(1477), "L")).toBe(false)
    expect(fitsInCode("1".repeat(7089), "L")).toBe(true)
  })
})

describe("checkDesign", () => {
  const ids = (changes, size = 29) => checkDesign(design(changes), size).map((warning) => warning.id)

  it("accepts the starting design, and a logo with high error correction", () => {
    expect(ids({})).toEqual([])
    expect(ids({ background: null })).toEqual([])
    expect(ids({ logo, level: "H" })).toEqual([])
  })

  it.each([
    ["contrast", { color: "#888888" }],
    ["contrast", { cornerColor: "#39ff14" }],
    ["inverted", { color: "#ffffff", background: "#000000" }],
    ["margin", { margin: 3 }],
    ["logo", { logo, level: "H", logoSize: 40 }],
    ["level", { logo }],
  ])("warns about %s", (id, changes) => {
    expect(ids(changes)).toEqual([id])
  })

  it("warns about too much content", () => {
    expect(ids({}, 77)).toEqual([])
    expect(ids({}, 81)).toEqual(["dense"])
  })

  it("keeps the logo away from the corners", () => {
    const { x, w, space } = logoBox(design({ logo, logoSize: 45, logoSpace: 3 }), 29)
    expect(x - space).toBeGreaterThanOrEqual(8)
    expect(x + w + space).toBeLessThanOrEqual(21)
  })
})

describe("drawing", () => {
  it("has the chosen width, and more height only for a caption", () => {
    expect(drawCode("a", design({ width: 777 }))).toMatchObject({ width: 777, height: 777 })
    expect(drawCode("a", design({ width: 1000 }), { hasCaption: true }).height).toBe(1112)
  })

  it("draws the same thing every time", () => {
    expect(toSvg(drawCode("a", design({ logo })))).toBe(toSvg(drawCode("a", design({ logo }))))
  })

  it("leaves out a transparent background", () => {
    expect(layers(drawCode("a", design({ background: null })))).toHaveLength(2)
  })

  it("joins neighbouring squares and keeps diagonal ones apart", () => {
    const loops = (rows) => outlineCells((x, y) => rows[y]?.[x] === "#", 3).filter(([op]) => op === "M").length
    expect(loops(["##.", ".#.", "..."])).toBe(1)
    expect(loops(["#..", ".#.", "..#"])).toBe(3)
    expect(loops([".#.", "#..", "..."])).toBe(2)
    expect(loops(["###", "#.#", "###"])).toBe(2)
  })

  it("outlines a drawn shape closely", () => {
    const alpha = (x, y) => Math.max(0, Math.min(255, 127.5 + (20 - Math.hypot(x - 30, y - 30)) * 255))
    const loops = traceOutline(alpha, 60, 60)
    expect(loops).toHaveLength(1)
    for (const [x, y] of loops[0]) expect(Math.abs(Math.hypot(x - 30, y - 30) - 20)).toBeLessThan(0.1)
  })
})
