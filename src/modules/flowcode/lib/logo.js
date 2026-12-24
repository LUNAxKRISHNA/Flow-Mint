const LONGEST_SIDE = 512 // px, enough for print and small enough to save with the design

/** A problem with a logo that the user can fix. The message is shown to them. */
export class LogoError extends Error {}

export async function loadImage(src) {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

/**
 * Read an image file as a logo.
 * @returns {Promise<{ src: string, w: number, h: number }>}
 * @throws {LogoError}
 */
export async function readLogo(file) {
  const url = URL.createObjectURL(file)
  try {
    const image = await loadImage(url)
    const [width, height] = [image.naturalWidth || LONGEST_SIDE, image.naturalHeight || LONGEST_SIDE] // an SVG may have no size
    const scale = Math.min(1, LONGEST_SIDE / Math.max(width, height))
    const canvas = document.createElement("canvas")
    canvas.width = Math.max(1, Math.round(width * scale))
    canvas.height = Math.max(1, Math.round(height * scale))
    const ctx = canvas.getContext("2d")
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    return { src: canvas.toDataURL("image/png"), w: canvas.width, h: canvas.height }
  } catch (err) {
    throw new LogoError("This image could not be opened. Use a PNG, JPG, WebP, or SVG file.", { cause: err })
  } finally {
    URL.revokeObjectURL(url)
  }
}
