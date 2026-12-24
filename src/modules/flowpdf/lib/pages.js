/**
 * The pages to print, in order. Each is `{ id, fileId, index, turn }`: `index` is its place in
 * the file, and `turn` how far the user turned it clockwise, in degrees. A photo is one page.
 */
export const pagesOf = (file) =>
  file.pages.slice(0, file.isPhoto ? 1 : undefined).map((_, index) => ({ id: `${file.id}/${index}`, fileId: file.id, index, turn: 0 }))

/** Move a page so that it ends up at position `to`, or at the nearest one that exists. */
export function movePage(pages, id, to) {
  const from = pages.findIndex((page) => page.id === id)
  const target = Math.min(Math.max(0, to), pages.length - 1)
  if (from === -1 || from === target) return pages
  const next = pages.filter((page) => page.id !== id)
  next.splice(target, 0, pages[from])
  return next
}

/** Turn every page that `matches` a quarter clockwise. */
export const turnPages = (pages, matches) =>
  pages.map((page) => (matches(page) ? { ...page, turn: (page.turn + 90) % 360 } : page))
