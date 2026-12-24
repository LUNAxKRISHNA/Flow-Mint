/** Why a PDF cannot be opened. `reason` is "locked", "damaged", or "other". */
export class PdfError extends Error {
  constructor(reason, options) {
    super(`PDF is not usable: ${reason}`, options)
    this.reason = reason
  }
}

// What pdfjs needs for some files: decoders for scans, fonts that a file does not include, and
// character maps for Chinese, Japanese, and Korean. Each is downloaded only when a file needs it.
const DATA_URLS = import.meta.glob(
  [
    "/node_modules/pdfjs-dist/wasm/{jbig2,openjpeg,qcms_bg}.wasm",
    "/node_modules/pdfjs-dist/standard_fonts/*.{pfb,ttf}",
    "/node_modules/pdfjs-dist/cmaps/*.bcmap",
  ],
  { query: "?url&no-inline", import: "default", eager: true }
)
const DATA_FOLDERS = { wasmUrl: "wasm", standardFontDataUrl: "standard_fonts", cMapUrl: "cmaps" }

class BundledData {
  async fetch({ kind, filename }) {
    const url = DATA_URLS[`/node_modules/pdfjs-dist/${DATA_FOLDERS[kind]}/${filename}`]
    const response = url && (await fetch(url))
    if (!response?.ok) throw new Error(`Could not load ${filename}`)
    return new Uint8Array(await response.arrayBuffer())
  }
}

/**
 * Open a PDF to read or draw its pages. pdfjs is loaded on demand, because it is large.
 * @param {Blob} file
 * @param {Object} [options] - More options for pdfjs
 * @returns {Promise<import("pdfjs-dist").PDFDocumentProxy>}
 * @throws {PdfError}
 */
export async function openPdf(file, options) {
  try {
    const [pdfjsLib, data] = await Promise.all([import("pdfjs-dist"), file.arrayBuffer()])
    // Point pdfjs at its bundled worker
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString()
    return await pdfjsLib.getDocument({ data, BinaryDataFactory: BundledData, ...options }).promise
  } catch (err) {
    throw toPdfError(err)
  }
}

export function toPdfError(err) {
  if (err?.name === "PasswordException") return new PdfError("locked", { cause: err })
  if (err?.name === "InvalidPDFException") return new PdfError("damaged", { cause: err })
  console.error("Could not open PDF:", err)
  return new PdfError("other", { cause: err })
}
