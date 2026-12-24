const MOST_PIXELS = 4000 // on the longest side: sharp on A4, and small enough for Safari

const PHOTO_NAME = /\.(jpe?g|png|webp|heic|heif|gif|bmp|avif|tiff?)$/i
const HEIC = /hei[cf]$/i

export const isPhoto = (file) => file.type.startsWith("image/") || PHOTO_NAME.test(file.name)
export const isHeic = (file) => HEIC.test(file.type) || HEIC.test(file.name)

/**
 * Draw a photo again: upright, not too large, and without hidden details such as the place it was
 * taken. PNG stays lossless.
 *
 * @param {Blob} file
 * @param {boolean} [keepsTransparency] - Otherwise the background becomes white, like paper
 * @returns {Promise<{ blob: Blob, w: number, h: number }>}
 * @throws when the browser cannot read it
 */
export async function readPhoto(file, keepsTransparency = false) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MOST_PIXELS / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const ctx = canvas.getContext("2d")
  if (!keepsTransparency) {
    ctx.fillStyle = "white"
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const type = keepsTransparency || file.type === "image/png" ? "image/png" : "image/jpeg"
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, 0.92))
  if (!blob) throw new Error("Could not read the photo")
  return { blob, w: canvas.width, h: canvas.height }
}
