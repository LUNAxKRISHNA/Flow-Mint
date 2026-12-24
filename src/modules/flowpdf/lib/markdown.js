import { byDirection, inReadingOrder, toLines, withoutRepeats } from "./textLines"

export const DEFAULT_MARKDOWN = { leaveOutRepeats: true, markPages: false }

const BULLET = /^(?:[•◦▪■●○‣∙·–—-]|[\uf0a7\uf0b7\uf0d8])\s+(?=\S)/
const NUMBER = /^(?:\(?(\d{1,3})[.)]|\(?([a-z])\))\s+(?=\S)/
const REFERENCE = /^\[\d{1,3}\]\s+(?=\S)/ // in a list of sources
const CJK = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f]/
const LEAST_WRAPPED = 30 // letters; shorter lines end on purpose
const MOST_HEADINGS = 4 // levels

const last = (list) => list[list.length - 1]
const half = (size) => Math.round(size * 2) / 2

/** Keep characters from being read as Markdown. */
const escape = (text) => text
  .replace(/[\\*`]/g, "\\$&")
  .replace(/(^|[^\p{L}\p{N}])_|_(?=[^\p{L}\p{N}]|$)/gu, (match) => match.replace("_", "\\_"))
  .replace(/<(?=[a-z/!?])/gi, "\\<")
const escapeStart = (text) => text.replace(/^(#{1,6}\s|>|[+-]\s|={3,}|-{3,}|~{3,}|\|)/, "\\$1").replace(/^(\d+)([.)]\s)/, "$1\\$2")
const withoutDots = (text) => text.replace(/\s*(?:\.\s?){5,}\s*/g, " … ")

/** Every word of the text, also with its hyphens. They tell how to join a word that was split. */
function wordsOf(pages) {
  const words = new Set()
  for (const { text } of pages.flatMap(({ lines }) => lines).flatMap(({ segments }) => segments)) {
    for (const [word] of text.toLowerCase().matchAll(/\p{L}+(?:[-‐]\p{L}+)*/gu)) {
      words.add(word.replaceAll("‐", "-"))
      word.split(/[-‐]/).forEach((part) => words.add(part))
    }
  }
  return words
}

/** Whether "peer-" and "reviewed" are two words with a hyphen, and not one word that was split. */
function keepsHyphen(first, second, words) {
  const [start, end] = [first.toLowerCase(), second.toLowerCase()]
  if (words.has(`${start}-${end}`)) return true
  if (words.has(start + end)) return false
  return start.length > 3 && end.length > 3 && words.has(start) && words.has(end)
}

/** Join two lines of one paragraph. */
function joinLines(before, after, words) {
  if (/\p{L}\u00ad$/u.test(before)) return before.slice(0, -1) + after
  const first = before.match(/(\p{L}+)[-‐]$/u)?.[1]
  const second = after.match(/^\p{L}+/u)?.[0]
  if (first && second && !/^(and|or|to|und|oder|et|ou|y|o)$/.test(second)) {
    const isOneWord = /^\p{Ll}/u.test(second) && !keepsHyphen(first, second, words)
    return (isOneWord ? before.slice(0, -1) : before) + after
  }
  if (/[\p{L}\d][-–]$/u.test(before) && /^\d/.test(after)) return before + after // "2024–2025"
  return before + (CJK.test(before.at(-1)) && CJK.test(after[0]) ? "" : " ") + after
}

/** Join columns that overlap, to know which cells are below each other. */
function mergeColumns(columns, segments) {
  const merged = []
  for (const { x, x2 } of [...columns, ...segments].sort((p, q) => p.x - q.x)) {
    if (merged.length && x < last(merged).x2) last(merged).x2 = Math.max(last(merged).x2, x2)
    else merged.push({ x, x2 })
  }
  return merged
}

/** Read a table that starts at a line, or return null. A table is recognised by cells below each other. */
function readTable(lines, from, words) {
  if (lines[from].segments.length < 2) return null
  let columns = []
  const found = [] // lines, with how far they are from the one before, in letter sizes
  let to = from
  for (; to < lines.length; to++) {
    const { segments, y, size } = lines[to]
    const gap = to > from ? y - lines[to - 1].y : 0
    if (gap < 0 || gap > 4 * size) break
    const next = mergeColumns(columns, segments)
    if (next.length < 2 || next.length < columns.length) break
    if (segments.length === 1 && gap > 1.4 * size) break
    columns = next
    found.push({ segments, gap: gap / size })
  }

  const gaps = found.slice(1).map(({ gap }) => gap)
  const tightest = Math.min(...gaps)
  const isTight = ({ gap }) => gap < Math.min(1.4, tightest * 1.25)
  const tight = found.slice(1).filter(isTight)
  // If rows are clearly apart, and lines between them have empty cells, then these lines go on with their row
  const areRowsApart = gaps.length - tight.length >= gaps.length / 3
    && tight.filter(({ segments }) => segments.length < columns.length).length >= tight.length / 4
  const rows = []
  for (const line of found) {
    const { segments, gap } = line
    const goesOn = rows.length > 0 && (areRowsApart ? isTight(line) : gap < 1.4 && (segments.length === 1 || segments[0].x >= columns[0].x2))
    if (goesOn) rows[rows.length - 1].push(...segments)
    else rows.push([...segments])
  }
  const full = rows.filter((row) => row.length > 1).length
  if (full < 2 || (rows.length < 3 && columns.length < 3)) return null
  const cells = rows.map((row) => columns.map(({ x, x2 }) => row
    .filter((segment) => segment.x < x2 && segment.x2 > x)
    .reduce((text, segment) => (text ? joinLines(text, segment.text, words) : segment.text), "")))
  return { block: { kind: "table", cells }, to }
}

/** The letter size of most text, and the usual distance between lines, in letter sizes. */
function measure(pages) {
  const sizes = new Map()
  let bold = 0
  let all = 0
  const gaps = []
  for (const line of pages.flatMap(({ lines }) => lines)) {
    for (const { text, size, isBold } of line.segments) {
      sizes.set(half(size), (sizes.get(half(size)) ?? 0) + text.length)
      all += text.length
      if (isBold) bold += text.length
    }
  }
  const body = [...sizes].sort((p, q) => q[1] - p[1])[0]?.[0] ?? 10
  for (const { lines } of pages) {
    for (let i = 1; i < lines.length; i++) {
      const gap = (lines[i].y - lines[i - 1].y) / body
      if (half(lines[i].size) === body && gap > 0.9 && gap < 2.6) gaps.push(gap)
    }
  }
  gaps.sort((p, q) => p - q)
  return { words: wordsOf(pages), body, isBoldBody: bold > all / 2, spacing: gaps.length < 5 ? 1.3 : gaps[Math.floor(gaps.length * 0.4)] }
}

/** Join the lines of a page into paragraphs, headings, list items, and tables. */
function toBlocks(lines, { body, isBoldBody, spacing, words }) {
  const blocks = []
  let previous = null
  // How far right the text around a line goes. Text that is short everywhere, like an address, was never wrapped.
  const edgeOf = ({ x, column, size }) => {
    const near = lines.filter((line) => line.column === column && Math.abs(line.size - size) < size * 0.08 && Math.abs(line.segments[0].x - x) < 5 * body)
    const isShort = near.every(({ segments }) => segments.reduce((sum, { text }) => sum + text.length, 0) < LEAST_WRAPPED)
    return isShort ? Infinity : Math.max(...near.map(({ segments }) => last(segments).x2))
  }

  for (let i = 0; i < lines.length; i++) {
    const table = readTable(lines, i, words)
    if (table) {
      blocks.push(table.block)
      i = table.to - 1
      previous = null
      continue
    }
    const { segments, y, column } = lines[i]
    const size = segments.toSorted((p, q) => q.text.length - p.text.length)[0].size
    const line = {
      text: withoutDots(segments.map(({ text }) => text).join(" ")),
      x: segments[0].x,
      x2: last(segments).x2,
      y,
      size,
      column,
      isBold: segments.every(({ isBold }) => isBold),
    }
    const isLarge = size >= body * 1.15
    const block = last(blocks)
    // Another paragraph if the first word would still have fit on the line before
    const isAfterShort = () => {
      const wordWidth = ((line.x2 - line.x) / line.text.length) * line.text.split(" ")[0].length
      return !CJK.test(line.text) && previous.x2 + wordWidth + 1.2 * size < edgeOf(previous)
    }
    // In the middle of a paragraph, a line can start with a number by chance
    const isInside = () => previous && block.kind === "text" && !block.isLarge && !/:$/.test(previous.text)
      && y > previous.y && y - previous.y < spacing * 1.15 * size && Math.abs(line.x - previous.x) < 0.3 * size && !isAfterShort()
    const number = line.text.match(NUMBER) ?? line.text.match(REFERENCE)
    const marker = isLarge ? null : line.text.match(BULLET) ?? (number && !isInside() ? number : null)

    const goesOn = () => {
      if (!previous || marker || Math.abs(size - previous.size) > size * 0.08) return false
      const gap = y - previous.y
      if (isLarge) return gap > 0 && gap < 1.6 * size && line.isBold === previous.isBold
      if (gap < 0) return /^\p{Ll}/u.test(line.text) && !/[.!?:]$/.test(previous.text) // in the next column
      if (gap > spacing * 1.25 * size) return false
      if (isAfterShort()) return false
      if (line.isBold !== previous.isBold && block.lines === 1) return false
      return block.kind === "item" ? line.x > block.x - 0.3 * size : line.x - previous.x < size || block.lines === 1 && line.x < previous.x
    }

    if (goesOn()) {
      block.text = joinLines(block.text, line.text, words)
      block.lines++
      block.isBold &&= line.isBold
    } else {
      const start = marker ? { kind: "item", marker: marker[1] ? `${marker[1]}.` : "-" } : { kind: "text" }
      // Letters and sources such as [1] stay, because Markdown has no lists for them
      const text = marker && !marker[2] && !marker[0].startsWith("[") ? line.text.slice(marker[0].length) : line.text
      blocks.push({ ...start, text, x: line.x, size, lines: 1, isBold: line.isBold, isLarge, isInBrackets: marker?.[0].startsWith("(") })
    }
    previous = line
  }

  for (const block of blocks) {
    // "(1) One, (2) two" in a sentence is not a list
    if (block.isInBrackets && block.text.includes(`(${parseInt(block.marker) + 1})`)) {
      Object.assign(block, { kind: "text", text: `(${parseInt(block.marker)}) ${block.text}` })
    }
    if (block.kind === "table" || !/\p{L}/u.test(block.text)) continue
    const isTitle = block.isLarge && block.lines <= 4 && block.text.length <= 250
    const isBoldTitle = !isBoldBody && block.isBold && block.lines <= 2 && block.text.length <= 100 && block.size >= body * 0.95 && !/[.,;:!]$/.test(block.text)
    const isNumbered = block.kind === "item" && block.marker !== "-"
    if ((block.kind === "text" && (isTitle || isBoldTitle)) || (isNumbered && isBoldTitle)) {
      Object.assign(block, { text: isNumbered ? `${block.marker} ${block.text}` : block.text, kind: "heading", size: isTitle ? half(block.size) : 0 })
    }
  }
  return blocks
}

function writeTable({ cells }) {
  const row = (values) => `| ${values.map((text) => escape(text).replaceAll("|", "\\|")).join(" | ")} |`
  return [row(cells[0]), row(cells[0].map(() => "---")), ...cells.slice(1).map(row)].join("\n")
}

/** Write blocks as Markdown. */
function writeBlocks(blocks, levels) {
  let markdown = ""
  let indents = [] // of the list that is being written
  let before = null
  for (const block of blocks) {
    let text
    if (block.kind === "item") {
      if (before?.kind !== "item") indents = []
      while (indents.length && block.x < last(indents).x - 3) indents.pop()
      if (!indents.length || block.x > last(indents).x + 3) indents.push({ x: block.x })
      const level = indents.slice(0, -1).reduce((sum, { width }) => sum + width, 0)
      last(indents).width = block.marker.length + 1
      text = `${" ".repeat(level)}${block.marker} ${escape(block.text)}`
    } else if (block.kind === "table") text = writeTable(block)
    else if (block.kind === "heading") text = `${"#".repeat(levels.get(block.size))} ${escape(block.text)}`
    else if (block.kind === "note") text = `<!-- ${block.text.replace(/-{2,}/g, "-")} -->`
    else text = escapeStart(escape(block.text))
    if (markdown) markdown += before.kind === "item" && block.kind === "item" ? "\n" : "\n\n"
    markdown += text
    before = block
  }
  return markdown
}

/**
 * Write the text of a PDF as Markdown. A PDF only says where letters are, so headings, lists, tables,
 * and columns are worked out from their size and place.
 *
 * @param {{ w: number, h: number, items: Object[] }[]} pages - From `readText`
 * @param {typeof DEFAULT_MARKDOWN} settings
 * @returns {{ markdown: string, emptyPages: number[] }} `emptyPages` count from 1. They have no text, like scans.
 */
export function toMarkdown(pages, { leaveOutRepeats, markPages }) {
  // Text in another direction, such as a note along the edge, comes after the page
  const directions = pages.map(({ h, items }) => byDirection(items).map((group) => ({ h, lines: toLines(group) })))
  const main = directions.map(([first], i) => first ?? { h: pages[i].h, lines: [] })
  const { pages: cleaned, repeated } = leaveOutRepeats ? withoutRepeats(main) : { pages: main, repeated: [] }
  const ordered = cleaned.map(({ lines }, i) => [inReadingOrder(lines), ...directions[i].slice(1).map((group) => group.lines)])
  const style = measure(ordered.map(([lines]) => ({ lines })))

  const emptyPages = []
  const blocks = []
  if (repeated.length) blocks.push({ kind: "note", text: `On many pages: ${repeated.join(" | ")}` })
  ordered.forEach((groups, i) => {
    const note = (text) => blocks.push({ kind: "note", text })
    if (markPages) note(`Page ${i + 1}`)
    if (!pages[i].items.length) {
      emptyPages.push(i + 1)
      note(`Page ${i + 1} has no text. It may be a scan or a picture.`)
      return
    }
    const added = groups.flatMap((lines) => toBlocks(lines, style))
    const [before, first] = [last(blocks), added[0]]
    // A sentence that goes on from the page before
    if (before?.kind !== "note" && before && first?.kind === "text" && ["text", "item"].includes(before.kind)
      && /^\p{Ll}/u.test(first.text) && !/[.!?:]$/.test(before.text)) {
      before.text = joinLines(before.text, first.text, style.words)
      added.shift()
    }
    blocks.push(...added)
  })

  const sizes = [...new Set(blocks.filter(({ kind }) => kind === "heading").map(({ size }) => size))].sort((p, q) => q - p)
  const levels = new Map(sizes.map((size, i) => [size, Math.min(i + 1, MOST_HEADINGS)]))
  return { markdown: `${writeBlocks(blocks, levels)}\n`, emptyPages }
}
