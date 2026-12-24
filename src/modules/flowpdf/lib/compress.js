/** How much photos are reduced. `dpi` is for a photo that fills the page, and `quality` is that of the JPG. */
export const COMPRESS_LEVELS = {
  sharp: { label: "Sharp", detail: "Good for printing.", dpi: 220, quality: 0.82 },
  balanced: { label: "Balanced", detail: "Good for reading and sharing.", dpi: 150, quality: 0.7 },
  small: { label: "Smallest", detail: "Photos lose some detail.", dpi: 100, quality: 0.5 },
}

export const DEFAULT_COMPRESS = { compressLevel: "balanced" }

/** Whether a smaller file is worth it, because a copy loses its bookmarks and fields that can be filled in. */
export const isWorthIt = (before, after) => before - after >= Math.max(20_000, before * 0.05)

export function formatSize(bytes) {
  if (bytes < 1000) return `${bytes} bytes`
  const [size, unit] = bytes < 999_500 ? [bytes / 1000, "KB"] : [bytes / 1e6, "MB"]
  return `${size < 10 ? size.toFixed(1) : Math.round(size)} ${unit}`
}

/**
 * What compressing did, in words.
 * @param {{ before: number, after: number, isKept: boolean }[]} sizes - In bytes, for every PDF
 */
export function describeSizes(sizes) {
  const total = (key) => sizes.reduce((sum, size) => sum + size[key], 0)
  const [before, after] = [total("before"), total("after")]
  const kept = sizes.filter(({ isKept }) => isKept).length
  if (kept === sizes.length) {
    return kept === 1 ? "This PDF is already small, so it was left as it was." : "These PDFs are already small, so they were left as they were."
  }
  const saved = Math.round((1 - after / before) * 100)
  const change = `${formatSize(before)} before, ${formatSize(after)} now${saved > 0 ? `: ${saved}% smaller` : ""}.`
  return kept ? `${change} ${kept} of ${sizes.length} PDFs ${kept === 1 ? "was" : "were"} already small, and left as before.` : change
}
