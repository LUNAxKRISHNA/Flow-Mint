// Turns page images into JPEG or PNG files away from the page, so that it stays responsive

let canvas = null
let ctx = null

self.onmessage = async ({ data: { bitmap, type, quality } }) => {
  try {
    if (!canvas) {
      canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
      ctx = canvas.getContext("2d", { willReadFrequently: true })
    }
    if (canvas.width !== bitmap.width || canvas.height !== bitmap.height) {
      canvas.width = bitmap.width
      canvas.height = bitmap.height
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height) // pages can be transparent
    ctx.drawImage(bitmap, 0, 0)
    bitmap.close()
    self.postMessage({ blob: await canvas.convertToBlob({ type, quality }) })
  } catch (err) {
    self.postMessage({ error: String(err) })
  }
}
