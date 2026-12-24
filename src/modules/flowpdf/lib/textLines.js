const CELL_GAP = 0.9 // in letter sizes; a wider gap separates columns
const WORD_GAP = 0.15
const LONE_MARKER = /^([•◦▪■●○‣∙·*–—-]|[\uf0a7\uf0b7\uf0d8]|\(?\d{1,3}[.)]|\(?[a-z]\)|\[\d{1,3}\])$/

const SPACED = /^[\p{Lu}\d&](?: [\p{Lu}\d&])+$/u // "T I T L E", a style for capital letters

/** Close the spaces inside words that are written with wide letters. */
function closeSpaced(items) {
  if (!items.some(({ text }) => text.length >= 7 && SPACED.test(text))) return items
  return items.map((item) => (SPACED.test(item.text) ? { ...item, text: item.text.replaceAll(" ", "") } : item))
}

/** The text pieces of one line, joined where they belong together. */
function toSegments(items) {
  const isRtl = items.filter((item) => item.isRtl).length > items.length / 2
  const sorted = items.toSorted((p, q) => (isRtl ? q.x + q.w - p.x - p.w : p.x - q.x))
  const segments = []
  for (const { text, x, w, size, isBold } of sorted) {
    const last = segments.at(-1)
    const gap = last ? (isRtl ? last.x - (x + w) : x - last.x2) : 0
    if (last?.text === "o" && gap > 0.5 * size) last.text = "◦" // the second kind of bullet in Word
    const isMarker = last && LONE_MARKER.test(last.text) // a bullet stands apart from its text
    if (last && (gap < CELL_GAP * Math.max(size, last.size) || (isMarker && gap < 5 * size))) {
      last.text += (gap > WORD_GAP * size || isMarker ? " " : "") + text
      last.x = Math.min(last.x, x)
      last.x2 = Math.max(last.x2, x + w)
      last.isBold &&= isBold
      if (text.length > last.most) Object.assign(last, { most: text.length, size })
    } else {
      segments.push({ text, x, x2: x + w, size, isBold, most: text.length })
    }
  }
  return segments.map(({ text, x, x2, size, isBold }) => ({ text, x, x2, size, isBold }))
}

/** Whether a piece is below others, and not next to them. Small text can be close to very large letters. */
function isBelow(item, line) {
  if (item.y - line.y < 0.25 * Math.min(item.size, line.size)) return false
  return line.items.some((other) => Math.min(item.x + item.w, other.x + other.w) - Math.max(item.x, other.x) > 0.3 * Math.min(item.w, other.w))
}

/**
 * Join pieces of text into lines, from top to bottom.
 * @returns {{ y: number, size: number, segments: { text: string, x: number, x2: number, size: number, isBold: boolean }[] }[]}
 */
export function toLines(items) {
  const lines = []
  for (const item of items.toSorted((p, q) => p.y - q.y || p.x - q.x)) {
    const line = lines.at(-1)
    // Raised and lowered numbers belong to the line next to them
    if (line && item.y - line.y < 0.5 * Math.max(item.size, line.size) && !isBelow(item, line)) {
      // Some programs print bold letters by printing them twice
      if (line.items.some((other) => other.text === item.text && Math.abs(other.x - item.x) < 1 && Math.abs(other.y - item.y) < 1)) continue
      line.items.push(item)
      if (item.size > line.size) Object.assign(line, { y: item.y, size: item.size })
    } else {
      lines.push({ y: item.y, size: item.size, items: [item] })
    }
  }
  return lines.map(({ y, size, items: own }) => ({ y, size, segments: toSegments(closeSpaced(own)) }))
}

/** Turn text of every direction upright, each direction on its own. The most common one goes first. */
export function byDirection(items) {
  const groups = new Map()
  for (const item of items) {
    const key = Math.round(item.angle / 5) % 72
    groups.set(key, [...(groups.get(key) ?? []), item])
  }
  return [...groups.values()].sort((p, q) => q.length - p.length).map((group) => {
    const turn = (group[0].angle * Math.PI) / 180
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
    return group.map((item) => ({ ...item, x: item.x * cos + item.y * sin, y: item.y * cos - item.x * sin }))
  })
}

const median = (values) => values.toSorted((p, q) => p - q)[values.length >> 1]
const LEAST_LINES = 5 // in two columns together

/** Whether these pieces are lines of running text, and not the cells of a table. */
function isRunningText(lines) {
  // Wide gaps between words, as in justified text, do not count
  const spans = lines.map(({ segments }) => ({ x: segments[0].x, x2: segments.at(-1).x2, length: segments.reduce((sum, { text }) => sum + text.length, 0) }))
  const width = Math.max(...spans.map(({ x2 }) => x2)) - Math.min(...spans.map(({ x }) => x))
  const gaps = lines.slice(1).map((line, i) => (line.y - lines[i].y) / line.size)
  return median(spans.map(({ length }) => length)) >= 20
    && median(spans.map(({ x, x2 }) => x2 - x)) >= width * 0.6
    && median(gaps) < 1.7
}

/** Only the pieces on one side of `start`. Lines of the same column get the same `column`. */
function sideOf(lines, start, isLeft) {
  const column = {}
  return lines
    .map((line) => ({ ...line, column, segments: line.segments.filter(({ x }) => (x < start) === isLeft) }))
    .filter((line) => line.segments.length)
}

/** Find the largest part of a page with two columns next to each other, or null. */
function findColumns(lines) {
  let best = null
  const starts = new Set(lines.flatMap(({ segments }) => segments.map(({ x }) => Math.floor(x))))
  for (const start of starts) {
    // Cells of a table further to the right are not part of the column
    const startsColumn = ({ segments, size }) => {
      const first = segments.find(({ x }) => x >= start)
      return Boolean(first) && first.x - start < 3 * size
    }
    const crosses = ({ segments }) => segments.some(({ x, x2 }) => x < start && x2 > start)
    for (let from = 0; from < lines.length; from++) {
      if (crosses(lines[from])) continue
      let to = from
      while (to < lines.length && !crosses(lines[to])) to++
      const end = to
      // From the first to the last line on the right, and what goes on below on the left
      while (from < to && !startsColumn(lines[from])) from++
      while (to > from && !startsColumn(lines[to - 1])) to--
      while (to > from && to < end && lines[to].segments.at(-1).x2 <= start && lines[to].y - lines[to - 1].y < 1.9 * lines[to].size) to++
      const part = lines.slice(from, to)
      const [left, right] = [sideOf(part, start, true), sideOf(part, start, false)]
      const least = Math.min(left.length, right.length)
      if (least >= 2 && left.length + right.length >= LEAST_LINES && least > (best?.least ?? 0) && isRunningText(left) && isRunningText(right)) best = { from, to, left, right, least }
      from = end
    }
  }
  return best
}

/** Put the lines of columns below each other, instead of next to each other. */
export function inReadingOrder(lines) {
  const found = findColumns(lines)
  if (!found) return lines
  const { from, to, left, right } = found
  return [lines.slice(0, from), left, right, lines.slice(to)].flatMap(inReadingOrder)
}

const EDGE = 0.12 // share of the page height where headers and footers are
const ONLY_NUMBER = /^\W*(\p{L}+\.?\s*)?#(\s*(\/|\p{L}+)\s*\d+)?\W*$/u // "- # -", "Page #", "# of 12"

/**
 * The text as it is, and with its first or last number as "#" if that could be the page number. Other
 * numbers count as different text, so that the total of every invoice stays.
 * @returns {{ key: string, text: string }[]}
 */
function readings(text, pageIndex) {
  const numbers = [...text.matchAll(/\d+/g)].filter((match) => match[0].length < 5)
  const asPage = [...new Set([numbers[0], numbers.at(-1)])].filter(Boolean).map((match) => {
    const plain = `${text.slice(0, match.index)}#${text.slice(match.index + match[0].length)}`
    return { key: `${plain} ${Number(match[0]) - pageIndex}`, text: plain }
  })
  return [{ key: text, text }, ...asPage]
}

/**
 * Take out titles, dates, and page numbers that repeat at the top or bottom of many pages.
 * @param {{ h: number, lines: Object[] }[]} pages
 * @returns {{ pages: Object[], repeated: string[] }} `repeated` has each text once, without page numbers
 */
export function withoutRepeats(pages) {
  if (pages.length < 2) return { pages, repeated: [] }
  const isAtEdge = (page, { y }) => y < page.h * EDGE || y > page.h * (1 - EDGE)
  const readingsOf = (page, index, line, { text }) => readings(text, index)
    .map((reading) => ({ ...reading, key: `${Math.round((line.y / page.h) * 50)} ${reading.key}` }))
  const counts = new Map()
  pages.forEach((page, index) => {
    const segments = page.lines.filter((line) => isAtEdge(page, line)).flatMap((line) => line.segments.map((segment) => readingsOf(page, index, line, segment)))
    new Set(segments.flat().map(({ key }) => key)).forEach((key) => counts.set(key, (counts.get(key) ?? 0) + 1))
  })
  const least = Math.max(2, pages.length * 0.4) // left and right pages can differ
  const repeated = new Set()
  const isKept = (page, index, line, segment) => {
    if (!isAtEdge(page, line)) return true
    const found = readingsOf(page, index, line, segment).find(({ key }) => counts.get(key) >= least)
    if (found && !ONLY_NUMBER.test(found.text)) repeated.add(found.text)
    return !found
  }
  const cleaned = pages.map((page, index) => ({
    ...page,
    lines: page.lines
      .map((line) => ({ ...line, segments: line.segments.filter((segment) => isKept(page, index, line, segment)) }))
      .filter((line) => line.segments.length),
  }))
  return { pages: cleaned, repeated: [...repeated] }
}
