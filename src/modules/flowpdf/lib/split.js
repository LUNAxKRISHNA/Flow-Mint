/** The ways to split, and their settings. */
export const DEFAULT_SPLIT = { splitBy: "page", ranges: "", every: 2 }

/**
 * Work out which pages go in which file.
 * @param {number} count - Number of pages
 * @param {typeof DEFAULT_SPLIT} settings - `ranges` is text such as "1-3, 5, 8-", where "8-" means to the end
 * @returns {{ parts: number[][], error: string | null, unused: number }} Pages count from 0.
 *   `unused` is how many pages are in no file.
 */
export function splitPages(count, { splitBy, ranges, every }) {
  const from = (start, end) => Array.from({ length: end - start + 1 }, (_, i) => start - 1 + i)
  const none = (error) => ({ parts: [], error, unused: 0 })
  if (!count) return none(null)
  if (splitBy !== "ranges") {
    const size = splitBy === "page" ? 1 : every
    const parts = Array.from({ length: Math.ceil(count / size) }, (_, i) => from(i * size + 1, Math.min(count, (i + 1) * size)))
    return { parts, error: null, unused: 0 }
  }

  const texts = ranges.split(/[,;\n]/).map((text) => text.trim()).filter(Boolean)
  if (!texts.length) return none("Type the pages of each file, such as 1-3, 4-6.")
  const parts = []
  for (const text of texts) {
    const match = text.match(/^(\d+)(?:\s*([-–—])\s*(\d*))?$/)
    if (!match) return none(`“${text}” is not a page or a range such as 1-3.`)
    const start = Number(match[1])
    const end = match[3] ? Number(match[3]) : match[2] ? count : start
    if (start < 1 || start > count || end > count) return none(`“${text}” does not fit. There ${count === 1 ? "is 1 page" : `are ${count} pages`}.`)
    if (end < start) return none(`“${text}” is the wrong way around. Type ${end}-${start}.`)
    parts.push(from(start, end))
  }
  return { parts, error: null, unused: count - new Set(parts.flat()).size }
}

/** The pages of each file together, so that every file stays its own PDF. */
export function pagesByFile(pages) {
  const parts = new Map()
  pages.forEach(({ fileId }, i) => parts.set(fileId, [...(parts.get(fileId) ?? []), i]))
  return [...parts.values()]
}

/** "notes-page-03" or "notes-pages-04-06". The zeros keep files in order in a folder. */
export function partName(base, part, count) {
  const number = (index) => String(index + 1).padStart(String(count).length, "0")
  return part.length === 1 ? `${base}-page-${number(part[0])}` : `${base}-pages-${number(part[0])}-${number(part.at(-1))}`
}
