import { encode } from "uqr"

/** Error correction levels, with the longest content in bytes. */
export const LEVELS = {
  L: { label: "Low", detail: "Works with up to 7% covered or damaged", longest: 2953 },
  M: { label: "Medium", detail: "Works with up to 15% covered or damaged", longest: 2331 },
  Q: { label: "High", detail: "Works with up to 25% covered or damaged", longest: 1663 },
  H: { label: "Highest", detail: "Works with up to 30% covered or damaged", longest: 1273 },
}

const LOGO_VERSION = 3 // smaller codes have no room between their corners

/** Content that does not fit in a code. The message is shown to the user. */
export class ContentError extends Error {}

/**
 * @param {string} text
 * @param {keyof LEVELS} level - The least error correction; more is used when it costs no space.
 * @param {boolean} [hasLogo]
 * @returns {{ size: number, isDark: (x: number, y: number) => boolean }} `size` is in squares
 * @throws {ContentError} when the text is too long
 */
export function makeCode(text, level, hasLogo = false) {
  let code
  try {
    code = encode(text, { ecc: level, boostEcc: true, border: 0, minVersion: hasLogo ? LOGO_VERSION : 1 })
  } catch (err) {
    const { longest } = LEVELS[level]
    const length = new TextEncoder().encode(text).length
    if (length <= longest) throw err
    const advice = level === "L" ? "Shorten it." : "Shorten it, or choose a lower error correction."
    throw new ContentError(`This is too long for a QR code: ${length} bytes, and the most is ${longest}. ${advice}`, { cause: err })
  }
  return { size: code.size, isDark: (x, y) => code.data[y]?.[x] ?? false }
}

/** Whether the text fits, without making the code when its length already settles it. */
export function fitsInCode(text, level) {
  if (new TextEncoder().encode(text).length <= LEVELS[level].longest) return true
  try {
    makeCode(text, level)
    return true // digits take less space
  } catch {
    return false
  }
}
