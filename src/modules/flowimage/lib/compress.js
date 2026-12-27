export const LEAST_QUALITY = 0.3 // below this, photos look broken
const STEPS = 6

/**
 * The best quality that stays within a file size.
 * @param {(quality: number) => Promise<Blob>} encode
 * @param {number} mostBytes
 * @param {number} best - The highest quality to try, from 0 to 1
 * @returns {Promise<{ blob: Blob, fits: boolean }>} The smallest one if none fits
 */
export async function encodeWithin(encode, mostBytes, best) {
  const first = await encode(best)
  if (first.size <= mostBytes) return { blob: first, fits: true }
  if (best <= LEAST_QUALITY) return { blob: first, fits: false }
  let blob = await encode(LEAST_QUALITY)
  if (blob.size > mostBytes) return { blob, fits: false }

  let [low, high] = [LEAST_QUALITY, best]
  for (let i = 0; i < STEPS; i++) {
    const quality = (low + high) / 2
    const next = await encode(quality)
    if (next.size <= mostBytes) {
      blob = next
      low = quality
    } else {
      high = quality
    }
  }
  return { blob, fits: true }
}

/** How much smaller to make the sides, so that a file that is too large may fit. */
export const nextScale = (bytes, mostBytes) => Math.min(0.9, Math.max(0.1, Math.sqrt(mostBytes / bytes) * 0.97))
