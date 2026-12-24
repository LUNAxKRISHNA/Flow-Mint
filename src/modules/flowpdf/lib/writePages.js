import {
  PDFArray, PDFDict, PDFNull, PDFObjectCopier, PDFPage,
  concatTransformationMatrix, degrees, drawObject, popGraphicsState, pushGraphicsState,
} from "@cantoo/pdf-lib"
import { placeMatrix, seenSize } from "./sheet"
import { shrinkPhotos } from "./shrinkPhotos"
import { copying, finishPdf, name, newPdf, openSources, printedAnnotations } from "./source"
import { drawingStore, storeItems, storeMark } from "./writeMark"

const invert = ([a, b, c, d, e, f]) => {
  const size = a * d - b * c
  return [d / size, -b / size, -c / size, a / size, (c * f - d * e) / size, (b * e - a * f) / size]
}

/** Draw over a page, upright as people see the page. `draw` gets the area of the page. */
function stamp(added, page, draw) {
  // Pages can share their list of contents, and only this one should change
  const contents = added.node.Contents()
  if (contents instanceof PDFArray) added.node.set(name("Contents"), contents.clone())
  const place = { x: 0, y: 0, ...seenSize(page) }
  added.pushOperators(
    pushGraphicsState(),
    concatTransformationMatrix(...invert(placeMatrix(page, place, place.h))),
    ...draw(place),
    popGraphicsState()
  )
}

/**
 * Make form fields part of their page. A field needs the form of its file, which is not copied, and
 * two files can use the same field names.
 */
function flattenFields(page) {
  const annots = page.node.Annots()
  if (!annots) return
  const fields = printedAnnotations(page).filter(({ isField }) => isField)
  const others = annots.asArray().filter((_, i) => {
    const annot = annots.lookup(i)
    return annot instanceof PDFDict && annot.lookup(name("Subtype")) !== name("Widget")
  })
  if (others.length === annots.size()) return
  page.pushOperators(...fields.flatMap(({ ref, matrix }) => [
    pushGraphicsState(), concatTransformationMatrix(...matrix), drawObject(page.node.newXObject("Field", ref)), popGraphicsState(),
  ]))
  const kept = PDFArray.withContext(page.node.context)
  others.forEach((annot) => kept.push(annot))
  page.node.set(name("Annots"), kept)
}

/**
 * Write PDFs made of whole pages. Pages are copied as they are, so nothing is drawn again.
 *
 * @param {number[][]} parts - The pages of each PDF, as indices in `pages`
 * @param {{ file: number, index: number, rotation: number, box?: number[] }[]} pages - `file` is an index
 *   in `files`, and `rotation` is clockwise, in degrees. A watermark and `items`, which are
 *   from `placeItem`, also need the `box`.
 * @param {{ name: string, blob: Blob, pageCount: number }[]} files
 * @param {(written: Uint8Array, part: number) => void} onPart
 * @param {{ mark?: Object, password?: string, compress?: Object, onPage?: (done: number) => void }} [options] -
 *   `mark` is from `readMark`, and `compress` is one of `COMPRESS_LEVELS`. `onPage` is told how many
 *   pages are done, over all parts.
 * @throws {import("./source").SourceError} when a file cannot be used
 */
export async function writeParts(parts, pages, files, onPart, { mark = null, password, compress = null, onPage = () => {} } = {}) {
  const sourceOf = openSources(files)
  const prepared = new Map() // source → its pages as they were, by reference
  let done = 0

  const prepare = (source) => {
    if (!prepared.has(source)) {
      const originals = source.getPages().map((page) => {
        flattenFields(page)
        page.node.delete(name("B")) // reading order of articles, which leads to other pages
        return { ref: page.ref, node: page.node }
      })
      prepared.set(source, originals)
    }
    return prepared.get(source)
  }

  for (const [partIndex, part] of parts.entries()) {
    const output = await newPdf()
    const drawingOf = drawingStore(output)
    const drawMark = await storeMark(drawingOf, mark)
    const copiers = new Map()

    const copierOf = async (file) => {
      if (!copiers.has(file)) {
        const source = await sourceOf(file)
        // A link would bring the page it leads to along, unseen. So only pages of this PDF can be reached.
        const included = new Set(part.filter((i) => pages[i].file === file).map((i) => pages[i].index))
        prepare(source).forEach(({ ref, node }, i) => source.context.assign(ref, included.has(i) ? node : PDFNull))
        copiers.set(file, PDFObjectCopier.for(source.context, output.context))
      }
      return copiers.get(file)
    }

    const used = new Set()
    for (const i of part) {
      const page = pages[i]
      await copying(page, files, async () => {
        const copier = await copierOf(page.file)
        const { ref } = prepare(await sourceOf(page.file))[page.index]
        let copy = copier.copy(ref)
        // Some files list one page twice
        if (used.has(copy)) copy = output.context.register(output.context.lookup(copy).clone())
        used.add(copy)
        const added = output.addPage(PDFPage.of(output.context.lookup(copy), copy, output))
        added.setRotation(degrees(page.rotation))
        if (mark || page.items?.length) {
          const drawItems = await storeItems(drawingOf, page.items)
          stamp(added, page, (place) => [...drawItems(added.node, place, 1), ...drawMark(added.node, place)])
        }
      })
      done++
      if (!compress) onPage(done)
    }
    // Nearly all of the time goes into the photos, so these count as the progress
    if (compress) await shrinkPhotos(output, compress, (share) => onPage(done - part.length + Math.floor(share * part.length)))
    onPart(await finishPdf(output, password), partIndex)
  }
}
