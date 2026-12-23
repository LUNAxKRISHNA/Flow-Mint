const QUALITY = 0.95 // for JPEG; PNG is lossless

/** How many pages to encode at once, leaving a processor core for the page itself. */
export const ENCODER_COUNT = globalThis.OffscreenCanvas
  ? Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1))
  : 1

/**
 * Turns a canvas into an image file. With a worker, `encode` copies the canvas before it
 * returns, so the next page can be drawn while this one is still being encoded.
 *
 * Uses a worker where possible. `canvas.toBlob` is the fallback for older browsers: it is
 * several times slower, partly because browsers run it only when the page is idle.
 *
 * @param {"image/jpeg" | "image/png"} type
 */
export function createEncoder(type) {
  if (!globalThis.OffscreenCanvas) {
    return {
      encode: async (canvas) => {
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY))
        if (!blob) throw new Error("Could not encode the rendered page")
        return blob
      },
      close: () => {},
    }
  }

  const worker = new Worker(new URL("./encode.worker.js", import.meta.url), { type: "module" })
  return {
    encode: async (canvas) => {
      const bitmap = await createImageBitmap(canvas)
      return new Promise((resolve, reject) => {
        worker.onmessage = ({ data }) => (data.blob ? resolve(data.blob) : reject(new Error(data.error)))
        worker.onerror = (event) => reject(new Error(event.message || "The encoder could not start"))
        worker.postMessage({ bitmap, type, quality: QUALITY }, [bitmap])
      })
    },
    close: () => worker.terminate(),
  }
}
