import { describe, expect, it } from "vitest"
import { DEFAULT_SETTINGS, PAPERS, placeMatrix, planOverview, planSheets } from "./sheet"

const mm = (value) => (value * 72) / 25.4
const A4_PAGE = { box: [0, 0, mm(210), mm(297)], rotation: 0 }
const pages = (count, page = A4_PAGE) => Array.from({ length: count }, () => page)
const plan = (list, settings) => planSheets(list, { ...DEFAULT_SETTINGS, ...settings })

describe("planSheets", () => {
  it("puts pages where a ruler would find them", () => {
    // 2 columns on upright A4: (210 - 2 × 10 - 5) / 2 = 92.5 mm wide, 136 mm high
    const { w, h, sheets } = plan(pages(4), { direction: "upright" })
    expect(w).toBeCloseTo(mm(210))
    expect(h).toBeCloseTo(mm(297))
    const pageH = (92.5 * 297) / 210
    const first = sheets[0][0]
    expect(first.x).toBeCloseTo(mm(10))
    expect(first.w).toBeCloseTo(mm(92.5))
    expect(first.y).toBeCloseTo(mm(10 + (136 - pageH) / 2))
    expect(sheets[0][3].x).toBeCloseTo(mm(10 + 92.5 + 5))
    expect(sheets[0][3].y).toBeCloseTo(first.y + mm(136 + 5))
  })

  it("goes from left to right, then down, and starts a new sheet when one is full", () => {
    const { sheets } = plan(pages(7), { perSheet: 6, direction: "upright" })
    expect(sheets.map((sheet) => sheet.map(({ page }) => page))).toEqual([[0, 1, 2, 3, 4, 5], [6]])
    expect(sheets[0][1].x).toBeGreaterThan(sheets[0][0].x)
    expect(sheets[0][2].y).toBeGreaterThan(sheets[0][1].y)
  })

  it("chooses the direction that shows the pages larger", () => {
    const isSideways = ({ w, h }) => w > h
    expect(isSideways(plan(pages(2), { perSheet: 2 }))).toBe(true)
    expect(isSideways(plan(pages(4), { perSheet: 4 }))).toBe(false)
    expect(isSideways(plan(pages(2, { ...A4_PAGE, rotation: 90 }), { perSheet: 2 }))).toBe(false)
    expect(isSideways(plan(pages(2), { perSheet: 2, direction: "upright" }))).toBe(false)
  })

  const shapes = [A4_PAGE, { box: [20, 30, 1000, 200], rotation: 0 }, { box: [0, 0, 100, 900], rotation: 270 }, { box: [-50, -50, 10, 10], rotation: 180 }]
  const everySetting = [2, 4, 6, 9].flatMap((perSheet) => Object.keys(PAPERS).flatMap((paper) =>
    ["upright", "sideways"].flatMap((direction) => [[0, 0], [30, 30], [10, 5]].map(([margin, gap]) => ({ perSheet, paper, direction, margin, gap })))))

  it("never stretches a page, cuts it off, or lets two overlap", () => {
    for (const settings of everySetting) {
      const list = Array.from({ length: 9 }, (_, i) => shapes[i % 4])
      const { w, h, sheets } = plan(list, settings)
      const edge = mm(settings.margin) - 0.001
      for (const sheet of sheets) {
        for (const [i, a] of sheet.entries()) {
          const { box, rotation } = list[a.page]
          const ratio = (box[2] - box[0]) / (box[3] - box[1])
          expect(a.w / a.h).toBeCloseTo(rotation % 180 ? 1 / ratio : ratio)
          expect(a.x >= edge && a.y >= edge && a.x + a.w <= w - edge && a.y + a.h <= h - edge).toBe(true)
          for (const b of sheet.slice(i + 1)) {
            const apart = Math.max(b.x - a.x - a.w, a.x - b.x - b.w, b.y - a.y - a.h, a.y - b.y - b.h)
            expect(apart).toBeGreaterThanOrEqual(mm(settings.gap) - 0.001)
          }
        }
      }
    }
  })

  it("draws cut lines halfway between pages, and outside only if there is space", () => {
    const across = (settings) => plan(pages(4), { direction: "upright", cutLines: true, ...settings }).cuts.filter((cut) => cut.x1 === cut.x2).map((cut) => cut.x1)
    expect(plan(pages(4)).cuts).toEqual([])
    const [left, middle, right] = across()
    expect(left).toBeCloseTo(mm(7.5))
    expect(middle).toBeCloseTo(mm(105))
    expect(right).toBeCloseTo(mm(202.5))
    expect(across({ margin: 0, gap: 0 })).toHaveLength(1)
  })
})

describe("planOverview", () => {
  it("shows one page at its own size", () => {
    expect(planOverview([{ box: [0, 0, 100, 200], rotation: 90 }])).toEqual({ w: 200, h: 100, hidden: 0, places: [{ page: 0, x: 0, y: 0, w: 200, h: 100 }] })
  })

  it("keeps the first pages when there are many, all inside", () => {
    const { w, h, places, hidden } = planOverview(pages(30))
    expect(places.length + hidden).toBe(30)
    expect(places.every((place) => place.x + place.w <= w + 0.001 && place.y + place.h <= h + 0.001)).toBe(true)
  })
})

describe("placeMatrix", () => {
  // The top left corner of the page as people see it, for each direction
  it.each([[0, 10, 80], [90, 10, 20], [180, 50, 20], [270, 50, 80]])("turns a page by %i degrees", (rotation, cornerX, cornerY) => {
    const size = rotation % 180 ? { w: 120, h: 80 } : { w: 80, h: 120 }
    const [a, b, c, d, e, f] = placeMatrix({ box: [10, 20, 50, 80], rotation }, { x: 5, y: 7, ...size }, 500)
    expect(a * cornerX + c * cornerY + e).toBeCloseTo(5)
    expect(b * cornerX + d * cornerY + f).toBeCloseTo(500 - 7)
  })
})
