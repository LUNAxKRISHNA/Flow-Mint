const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10]
/** What decides how the picture looks. Everything else, such as text, dates, and camera details, goes. */
const KEPT = ["IHDR", "PLTE", "IDAT", "IEND", "tRNS", "gAMA", "cHRM", "sRGB", "iCCP", "cICP", "sBIT", "pHYs"]

/**
 * Take the hidden details out of a PNG without touching the picture. PNG has no quality to lower, so
 * saving one again can make it larger.
 * @param {Uint8Array} bytes
 * @returns {Uint8Array[] | null} The parts to keep, or null if the file is damaged or was saved sideways
 */
export function stripPng(bytes) {
  if (SIGNATURE.some((value, i) => bytes[i] !== value)) return null
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const parts = [bytes.subarray(0, 8)]
  let at = 8
  while (at + 12 <= bytes.length) {
    const end = at + 12 + view.getUint32(at)
    if (end > bytes.length) return null
    const kind = String.fromCharCode(...bytes.subarray(at + 4, at + 8))
    if (kind === "eXIf") return null // it can hold a direction, which has to be drawn
    if (KEPT.includes(kind)) parts.push(bytes.subarray(at, end))
    if (kind === "IEND") return parts
    at = end
  }
  return null
}
