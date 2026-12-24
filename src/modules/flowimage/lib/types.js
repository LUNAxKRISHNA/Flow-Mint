/** What an image can be saved as. */
export const TYPES = {
  jpg: { label: "JPG", type: "image/jpeg", isLossy: true },
  png: { label: "PNG", type: "image/png", isLossy: false },
  webp: { label: "WebP", type: "image/webp", isLossy: true },
}

const EXTENSIONS = { jpg: "jpg", jpeg: "jpg", jfif: "jpg", png: "png", webp: "webp", gif: "gif", bmp: "bmp", avif: "avif", heic: "heic", heif: "heic", svg: "svg" }
const MIME = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/bmp": "bmp", "image/avif": "avif", "image/heic": "heic", "image/heif": "heic", "image/svg+xml": "svg" }

/** What kind of image a file is, such as "jpg", or null if it is something else. */
export const kindOf = ({ type, name }) => MIME[type] ?? EXTENSIONS[name.split(".").at(-1).toLowerCase()] ?? null

/**
 * The key of `TYPES` to save an image as.
 * @param {string} format - A key of `TYPES`, or "keep" for the one it has
 * @param {{ kind: string, hasAlpha: boolean }} image
 * @param {boolean} canWebp - Safari can open WebP, but not make it
 */
export function outputType(format, { kind, hasAlpha }, canWebp) {
  const wanted = format === "keep" ? kind : format
  if (wanted === "webp" && !canWebp) return hasAlpha ? "png" : "jpg"
  if (TYPES[wanted]) return wanted
  return hasAlpha || ["gif", "bmp"].includes(kind) ? "png" : "jpg"
}
