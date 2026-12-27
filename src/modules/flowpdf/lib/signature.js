import { readPhoto } from "@/shared/images/photo"

export const PAD = { w: 460, h: 180 } // px, the area to sign in
const LINE = 2.6 // px
const SHARPNESS = 4
const EDGE = 4 // px around the signature

/** Draw lines made of points, smoothly. A single point becomes a dot. */
export function drawStrokes(ctx, strokes, color) {
  ctx.strokeStyle = ctx.fillStyle = color
  ctx.lineWidth = LINE
  ctx.lineCap = ctx.lineJoin = "round"
  for (const points of strokes) {
    ctx.beginPath()
    if (points.length === 1) {
      ctx.arc(...points[0], LINE * 0.7, 0, 2 * Math.PI)
      ctx.fill()
      continue
    }
    ctx.moveTo(...points[0])
    for (let i = 1; i < points.length - 1; i++) {
      const [x, y] = points[i]
      const [nextX, nextY] = points[i + 1]
      ctx.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2)
    }
    ctx.lineTo(...points.at(-1))
    ctx.stroke()
  }
}

/** The area that `strokes` cover, with a little space, inside the pad. */
export function strokeBounds(strokes) {
  const points = strokes.flat()
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)]
  const left = Math.max(0, Math.min(...xs) - EDGE)
  const top = Math.max(0, Math.min(...ys) - EDGE)
  return { x: left, y: top, w: Math.min(PAD.w, Math.max(...xs) + EDGE) - left, h: Math.min(PAD.h, Math.max(...ys) + EDGE) - top }
}

async function toImage(canvas) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"))
  if (!blob) throw new Error("Could not make the signature")
  return { blob, w: canvas.width, h: canvas.height, name: "Signature", url: URL.createObjectURL(blob) }
}

/** A drawn signature as an image without a background. */
export function strokesToImage(strokes, color) {
  const { x, y, w, h } = strokeBounds(strokes)
  const canvas = document.createElement("canvas")
  canvas.width = Math.ceil(w * SHARPNESS)
  canvas.height = Math.ceil(h * SHARPNESS)
  const ctx = canvas.getContext("2d")
  ctx.scale(SHARPNESS, SHARPNESS)
  ctx.translate(-x, -y)
  drawStrokes(ctx, strokes, color)
  return toImage(canvas)
}

/**
 * Make the paper around dark ink see-through. Changes `data`, which is RGBA.
 * @returns {{ x: number, y: number, w: number, h: number } | null} The area with ink, or null without any
 */
export function removePaper(data, width, height) {
  const lights = new Uint8Array(data.length / 4)
  const counts = new Array(256).fill(0)
  for (let i = 0; i < lights.length; i++) {
    lights[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]
    counts[lights[i]]++
  }
  // Most of the photo is paper, so the light in the middle of all of them is that of the paper
  let paper = 0
  for (let seen = 0; paper < 255 && (seen += counts[paper]) < lights.length / 2; paper++);
  const [ink, blank] = [paper * 0.55, paper * 0.8]

  let [left, top, right, bottom] = [width, height, -1, -1]
  for (let i = 0; i < lights.length; i++) {
    const strength = Math.min(1, Math.max(0, (blank - lights[i]) / (blank - ink)))
    data[i * 4 + 3] = Math.round(data[i * 4 + 3] * strength)
    if (strength < 0.5) continue
    const [x, y] = [i % width, Math.floor(i / width)]
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, y)
    bottom = Math.max(bottom, y)
  }
  return right < 0 ? null : { x: left, y: top, w: right - left + 1, h: bottom - top + 1 }
}

/**
 * A signature from a photo or image.
 * @param {File} file
 * @param {boolean} withoutPaper - Whether to remove a light background
 * @throws when it cannot be read, or has nothing dark on it
 */
export async function photoToImage(file, withoutPaper) {
  const photo = await readPhoto(file, true)
  const bitmap = await createImageBitmap(photo.blob)
  const scale = Math.min(1, 1600 / Math.max(photo.w, photo.h)) // more than enough for the size of a signature
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(photo.w * scale))
  canvas.height = Math.max(1, Math.round(photo.h * scale))
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const isClear = pixels.data.some((value, i) => i % 4 === 3 && value < 128) // it has no background already
  if (!withoutPaper || isClear) return toImage(canvas)

  const area = removePaper(pixels.data, canvas.width, canvas.height)
  if (!area) throw new Error("No ink found")
  canvas.width = area.w // also clears it
  canvas.height = area.h
  ctx.putImageData(pixels, -area.x, -area.y)
  return toImage(canvas)
}
