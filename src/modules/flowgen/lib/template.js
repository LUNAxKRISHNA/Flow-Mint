import { PdfError, openPdf } from "@/shared/pdf/pdfjs"

/** A problem with the template that the user can fix. The message is shown to them. */
export class TemplateError extends Error {}

const PDF_PROBLEMS = {
  locked: "This PDF is password-protected. Remove the password and try again.",
  damaged: "This PDF is damaged or is not a real PDF. Try another file.",
  other: "Could not open this PDF. Check your connection and try again.",
}

/** Draw the first page of a PDF at twice its size. */
async function readPdf(file, onStep) {
  try {
    onStep("Reading the PDF")
    const pdf = await openPdf(file)
    onStep("Drawing page 1")
    const page = await pdf.getPage(1)
    const viewport = page.getViewport({ scale: 2 }) // 2x for high resolution
    const { width, height } = page.getViewport({ scale: 1 })

    const canvas = document.createElement("canvas")
    canvas.width = viewport.width
    canvas.height = viewport.height
    await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise
    return { image: canvas.toDataURL("image/png"), pageSize: { w: width, h: height } }
  } catch (err) {
    if (!(err instanceof PdfError)) console.error("Could not draw PDF:", err)
    throw new TemplateError(PDF_PROBLEMS[err.reason ?? "other"], { cause: err })
  }
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new TemplateError("This image could not be opened. Try another file."))
    img.src = src
  })
}

async function readImage(file, onStep) {
  onStep("Opening the image")
  const image = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new TemplateError("This file could not be read. Try again."))
    reader.readAsDataURL(file)
  })
  await loadImage(image) // fails if it is not really an image
  return { image, pageSize: null }
}

/**
 * Turn an image or PDF file into a template.
 * @param {File} file
 * @param {(step: string) => void} onStep - Told what is happening
 * @returns {Promise<{ image: string, pageSize: { w: number, h: number } | null }>}
 *   A data URL, and the page size in pt for a PDF
 * @throws {TemplateError} when the file cannot be used
 */
export function readTemplate(file, onStep) {
  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) return readPdf(file, onStep)
  if (file.type.startsWith("image/")) return readImage(file, onStep)
  return Promise.reject(new TemplateError("This file type is not supported. Use a PNG, JPG, WebP, or PDF file."))
}

/** A small JPEG of the template for the project list, or null if it cannot be drawn. */
export async function makeThumbnail(image) {
  try {
    const img = await loadImage(image)
    const scale = Math.min(1, 480 / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement("canvas")
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
    const ctx = canvas.getContext("2d")
    ctx.fillStyle = "#ffffff" // JPEG has no transparency
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL("image/jpeg", 0.8)
  } catch {
    return null
  }
}
