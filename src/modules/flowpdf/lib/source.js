import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFStream } from "@cantoo/pdf-lib"

/** A problem with one file. The message is shown to the user. */
export class SourceError extends Error {}

const HIDDEN = 2
const PRINT = 4
export const name = (text) => PDFName.of(text)

const numbers = (array) => (array instanceof PDFArray ? array.asArray().map((_, i) => array.lookup(i, PDFNumber).asNumber()) : null)

/** The matrix that fits the drawing of an annotation into its place on the page, as PDF viewers do. */
function annotationMatrix(rect, bbox, [a, b, c, d, e, f]) {
  const xs = []
  const ys = []
  for (const x of [bbox[0], bbox[2]]) {
    for (const y of [bbox[1], bbox[3]]) {
      xs.push(a * x + c * y + e)
      ys.push(b * x + d * y + f)
    }
  }
  const [left, bottom] = [Math.min(...xs), Math.min(...ys)]
  const [w, h] = [Math.max(...xs) - left, Math.max(...ys) - bottom]
  if (!w || !h) return null
  const scaleX = Math.abs(rect[2] - rect[0]) / w
  const scaleY = Math.abs(rect[3] - rect[1]) / h
  return [scaleX, 0, 0, scaleY, Math.min(rect[0], rect[2]) - left * scaleX, Math.min(rect[1], rect[3]) - bottom * scaleY]
}

/** Filled-in form fields, stamps, and notes. They are not part of the page itself, but are printed with it. */
export function printedAnnotations(page) {
  const annots = page.node.Annots()
  if (!annots) return []
  return annots.asArray().flatMap((_, i) => {
    const annot = annots.lookup(i)
    if (!(annot instanceof PDFDict)) return []
    const flags = annot.lookup(name("F"))
    const flagBits = flags instanceof PDFNumber ? flags.asNumber() : 0
    if (flagBits & HIDDEN || !(flagBits & PRINT) || annot.lookup(name("Subtype")) === name("Popup")) return []

    const states = annot.lookup(name("AP"))
    let ref = states instanceof PDFDict ? states.get(name("N")) : null
    const byState = page.node.context.lookup(ref)
    if (byState instanceof PDFDict) { // one drawing per state, such as a ticked and an empty box
      const state = annot.lookup(name("AS"))
      ref = state instanceof PDFName ? byState.get(state) : null
    }
    const form = page.node.context.lookup(ref)
    if (!(form instanceof PDFStream)) return []
    const rect = numbers(annot.lookup(name("Rect")))
    const bbox = numbers(form.dict.lookup(name("BBox")))
    const matrix = rect && bbox && annotationMatrix(rect, bbox, numbers(form.dict.lookup(name("Matrix"))) ?? [1, 0, 0, 1, 0, 0])
    if (!matrix) return []
    form.dict.set(name("Type"), name("XObject")) // both are optional here, but not on a sheet
    form.dict.set(name("Subtype"), name("Form"))
    return [{ ref, matrix, isField: annot.lookup(name("Subtype")) === name("Widget") }]
  })
}

async function openSource({ name: fileName, blob, pageCount }) {
  const data = new Uint8Array(await blob.arrayBuffer())
  // An empty password opens files that only restrict editing
  const source = await PDFDocument.load(data, { password: "", updateMetadata: false })
  if (source.getPageCount() !== pageCount) throw new Error("The page count differs from the preview")
  if (source.catalog.lookup(name("AcroForm")) instanceof PDFDict) {
    try {
      source.getForm().updateFieldAppearances() // some files leave drawing the values to the viewer
    } catch (err) {
      throw new SourceError(`“${fileName}” has form fields that cannot be copied. Print it to a new PDF, and add that one instead.`, { cause: err })
    }
    await source.flush()
  }
  return source
}

/**
 * Opens files when they are first needed, and keeps them open.
 * @param {{ name: string, blob: Blob, pageCount: number }[]} files
 */
export function openSources(files) {
  const sources = new Map()
  return async (file) => {
    if (!sources.has(file)) sources.set(file, await openSource(files[file]))
    return sources.get(file)
  }
}

/** Give a problem with one page a message that names it. */
export async function copying(page, files, work) {
  try {
    return await work()
  } catch (err) {
    if (err instanceof SourceError) throw err
    console.error("Could not copy page:", err)
    throw new SourceError(`Page ${page.index + 1} of “${files[page.file].name}” could not be copied. Remove it, or print the file to a new PDF and add that one.`, { cause: err })
  }
}

/**
 * The finished file. With a password, it is encrypted with AES-256 and opens only with that password.
 * @param {PDFDocument} pdf
 * @param {string} [password]
 */
export function finishPdf(pdf, password) {
  if (password) pdf.encrypt({ userPassword: password, ownerPassword: password })
  return pdf.save({ objectsPerTick: Infinity })
}

/** An empty PDF to write to. */
export async function newPdf() {
  const pdf = await PDFDocument.create()
  pdf.setProducer("FlowMint")
  pdf.setCreator("FlowMint")
  return pdf
}
