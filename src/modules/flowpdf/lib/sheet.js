const PT_PER_MM = 72 / 25.4

export const PAPERS = {
  a4: { label: "A4", w: 210, h: 297 },
  letter: { label: "Letter", w: 215.9, h: 279.4 },
}

/** Columns and rows on an upright sheet. On a sideways one they change places. */
const GRIDS = { 2: [1, 2], 4: [2, 2], 6: [2, 3], 9: [3, 3] }

/** `direction` can be "auto": the one that shows the pages larger. Margin and gap are in mm. */
export const DEFAULT_SETTINGS = { perSheet: 4, paper: "a4", direction: "auto", margin: 10, gap: 5, cutLines: false }

/** Size of a page as people see it, after turning. */
export const seenSize = ({ box: [left, bottom, right, top], rotation }) => {
  const [w, h] = [right - left, top - bottom]
  return rotation % 180 ? { w: h, h: w } : { w, h }
}

function layOut({ perSheet, paper, margin, gap }, isSideways) {
  const size = PAPERS[paper]
  const [w, h] = (isSideways ? [size.h, size.w] : [size.w, size.h]).map((mm) => mm * PT_PER_MM)
  const [cols, rows] = isSideways ? GRIDS[perSheet].toReversed() : GRIDS[perSheet]
  const [edge, space] = [margin * PT_PER_MM, gap * PT_PER_MM]
  const cell = { w: (w - 2 * edge - (cols - 1) * space) / cols, h: (h - 2 * edge - (rows - 1) * space) / rows }
  return { w, h, cols, rows, edge, space, cell }
}

const fit = (cell, { w, h }) => Math.min(cell.w / w, cell.h / h)

function chooseLayout(pages, settings) {
  const upright = layOut(settings, false)
  const sideways = layOut(settings, true)
  if (settings.direction !== "auto") return settings.direction === "sideways" ? sideways : upright
  const total = (layout) => pages.reduce((sum, page) => sum + fit(layout.cell, seenSize(page)), 0)
  return total(sideways) > total(upright) * 1.001 ? sideways : upright
}

/** Lines over the whole sheet, halfway between pages, and around the outside if the margin has space. */
function cutLines({ w, h, cols, rows, edge, space, cell }) {
  const along = (count, size, length) => {
    const lines = Array.from({ length: count - 1 }, (_, i) => edge + (i + 1) * (size + space) - space / 2)
    return edge > space / 2 ? [edge - space / 2, ...lines, length - edge + space / 2] : lines
  }
  return [
    ...along(cols, cell.w, w).map((x) => ({ x1: x, y1: 0, x2: x, y2: h })),
    ...along(rows, cell.h, h).map((y) => ({ x1: 0, y1: y, x2: w, y2: y })),
  ]
}

/**
 * Work out where every page goes. The preview and the export both use this plan.
 * All lengths are in pt from the top left of the sheet.
 *
 * @param {{ box: number[], rotation: number }[]} pages - `rotation` is clockwise, in degrees
 * @param {typeof DEFAULT_SETTINGS} settings
 * @returns {{ w: number, h: number, cuts: Object[], sheets: { page: number, x: number, y: number, w: number, h: number }[][] }}
 *   `page` is an index in `pages`. Pages are centred in their space and never stretched.
 */
export function planSheets(pages, settings) {
  const layout = chooseLayout(pages, settings)
  const { w, h, cols, edge, space, cell } = layout
  const sheets = []
  pages.forEach((page, i) => {
    const slot = i % settings.perSheet
    if (slot === 0) sheets.push([])
    const size = seenSize(page)
    const scale = fit(cell, size)
    const [pageW, pageH] = [size.w * scale, size.h * scale]
    sheets.at(-1).push({
      page: i,
      x: edge + (slot % cols) * (cell.w + space) + (cell.w - pageW) / 2,
      y: edge + Math.floor(slot / cols) * (cell.h + space) + (cell.h - pageH) / 2,
      w: pageW,
      h: pageH,
    })
  })
  return { w, h, cuts: settings.cutLines ? cutLines(layout) : [], sheets }
}

const MOST_SHOWN = 12

/**
 * Pages next to each other at their own size, to look at and not to print.
 * @returns {{ w: number, h: number, places: Object[], hidden: number }} `hidden` is how many did not fit
 */
export function planOverview(pages) {
  const shown = pages.slice(0, MOST_SHOWN)
  const sizes = shown.map(seenSize)
  const cell = { w: Math.max(...sizes.map(({ w }) => w)), h: Math.max(...sizes.map(({ h }) => h)) }
  const cols = Math.ceil(Math.sqrt(shown.length))
  const rows = Math.ceil(shown.length / cols)
  const space = shown.length > 1 ? Math.max(cell.w, cell.h) * 0.06 : 0
  return {
    w: cols * (cell.w + space) - space,
    h: rows * (cell.h + space) - space,
    places: sizes.map(({ w, h }, page) => ({
      page,
      x: (page % cols) * (cell.w + space) + (cell.w - w) / 2,
      y: Math.floor(page / cols) * (cell.h + space) + (cell.h - h) / 2,
      w,
      h,
    })),
    hidden: pages.length - shown.length,
  }
}

/**
 * The PDF matrix that puts the visible area of a page in its place. PDF counts from the bottom left.
 * @returns {number[]} [a, b, c, d, e, f]
 */
export function placeMatrix({ box: [left, bottom, right, top], rotation }, { x, y, w, h }, sheetHeight) {
  const scale = w / (rotation % 180 ? top - bottom : right - left)
  const low = sheetHeight - y - h
  const [a, b, c, d, e, f] = {
    0: [scale, 0, 0, scale, x, low],
    90: [0, -scale, scale, 0, x, low + h],
    180: [-scale, 0, 0, -scale, x + w, low + h],
    270: [0, scale, -scale, 0, x + w, low],
  }[rotation]
  return [a, b, c, d, e - a * left - c * bottom, f - b * left - d * bottom]
}
