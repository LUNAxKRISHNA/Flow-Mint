import { seenSize } from "./sheet"

const MOST_PIXELS = 16_000_000 // Safari cannot draw more than 16.7 million

/** `imageDpi` is how many pixels an inch of the page gets. */
export const DEFAULT_IMAGES = { imageType: "jpg", imageDpi: 150 }

export const IMAGE_TYPES = {
  jpg: { label: "JPG", type: "image/jpeg" },
  png: { label: "PNG", type: "image/png" },
}

/**
 * The size of the image of a page. Very large pages get fewer pixels than asked for.
 * @returns {{ w: number, h: number, scale: number, isReduced: boolean }} `w` and `h` in px, and
 *   `scale` in px per pt
 */
export function imageSize(page, dpi) {
  const { w, h } = seenSize(page)
  const wanted = dpi / 72
  const scale = Math.min(wanted, Math.sqrt(MOST_PIXELS / (w * h)))
  return { w: Math.max(1, Math.round(w * scale)), h: Math.max(1, Math.round(h * scale)), scale, isReduced: scale < wanted }
}
