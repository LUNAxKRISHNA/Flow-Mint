import {
  PDFArray, PDFDict, PDFObjectCopier, PDFRawStream, PDFStream,
  clip, concatTransformationMatrix, decodePDFRawStream, drawObject, endPath, lineTo, moveTo,
  popGraphicsState, pushGraphicsState, rectangle, setDashPattern, setLineWidth, setStrokingRgbColor, stroke,
} from "@cantoo/pdf-lib"
import { placeMatrix, seenSize } from "./sheet"
import { copying, finishPdf, name, newPdf, openSources, printedAnnotations } from "./source"
import { drawingStore, storeItems, storeMark } from "./writeMark"

/** Everything a page draws, as one piece that can be placed on a sheet. Null for a blank page. */
function pageForm(page, box) {
  const { context } = page.node
  const contents = page.node.Contents()
  if (!contents) return null
  const streams = contents instanceof PDFArray
    ? Array.from({ length: contents.size() }, (_, i) => contents.lookup(i, PDFStream))
    : [contents]
  const parts = streams.map((stream) => (stream instanceof PDFRawStream ? decodePDFRawStream(stream).decode() : stream.getUnencodedContents()))

  const bytes = new Uint8Array(parts.reduce((sum, part) => sum + part.length + 1, 0))
  let at = 0
  for (const part of parts) {
    bytes.set(part, at)
    at += part.length
    bytes[at++] = 10 // a word can end with one stream and the next begin with another
  }
  const form = { Type: "XObject", Subtype: "Form", BBox: box, Resources: page.node.Resources() ?? {} }
  const group = page.node.lookup(name("Group"))
  if (group instanceof PDFDict) form.Group = group // how transparent parts are mixed
  return context.flateStream(bytes, form)
}

/**
 * Write the sheets of a plan. Pages are copied, so text stays text.
 *
 * @param {{ w: number, h: number, cuts: Object[], sheets: Object[][] }} plan - From `planSheets`
 * @param {{ file: number, index: number, box: number[], rotation: number }[]} pages - `file` is an index in `files`.
 *   `items` are from `placeItem`.
 * @param {{ name: string, blob: Blob, pageCount: number }[]} files
 * @param {{ mark?: Object, password?: string, onSheet?: (done: number) => void }} [options] - `mark` is
 *   from `readMark`, and goes on every page
 * @returns {Promise<Uint8Array>}
 * @throws {SourceError} when a file cannot be used
 */
export async function writeSheets(plan, pages, files, { mark = null, password, onSheet = () => {} } = {}) {
  const output = await newPdf()
  const drawingOf = drawingStore(output)
  const drawMark = await storeMark(drawingOf, mark)
  const sourceOf = openSources(files)
  const copiers = new Map() // one per file, so that what pages share is stored once

  for (const [i, places] of plan.sheets.entries()) {
    const sheet = output.addPage([plan.w, plan.h])
    const draw = (ref) => drawObject(sheet.node.newXObject("P", ref))
    for (const place of places) {
      const page = pages[place.page]
      await copying(page, files, async () => {
        const source = await sourceOf(page.file)
        if (!copiers.has(page.file)) copiers.set(page.file, PDFObjectCopier.for(source.context, output.context))
        const copier = copiers.get(page.file)
        const sourcePage = source.getPage(page.index)
        const [left, bottom, right, top] = page.box
        const form = pageForm(sourcePage, page.box)
        const seen = { ...place, y: plan.h - place.y - place.h }
        const drawItems = await storeItems(drawingOf, page.items)
        sheet.pushOperators(
          pushGraphicsState(),
          concatTransformationMatrix(...placeMatrix(page, place, plan.h)),
          rectangle(left, bottom, right - left, top - bottom), clip(), endPath(),
          ...(form ? [draw(output.context.register(copier.copy(form)))] : []),
          ...printedAnnotations(sourcePage).flatMap(({ ref, matrix }) => [
            pushGraphicsState(), concatTransformationMatrix(...matrix), draw(copier.copy(ref)), popGraphicsState(),
          ]),
          popGraphicsState(),
          pushGraphicsState(),
          rectangle(seen.x, seen.y, seen.w, seen.h), clip(), endPath(),
          ...drawItems(sheet.node, seen, place.w / seenSize(page).w),
          popGraphicsState(),
          ...drawMark(sheet.node, seen)
        )
      })
    }
    if (plan.cuts.length) {
      sheet.pushOperators(
        pushGraphicsState(), setLineWidth(0.5), setStrokingRgbColor(0.55, 0.55, 0.55), setDashPattern([4, 4], 0),
        ...plan.cuts.flatMap(({ x1, y1, x2, y2 }) => [moveTo(x1, plan.h - y1), lineTo(x2, plan.h - y2), stroke()]),
        popGraphicsState()
      )
    }
    onSheet(i + 1)
  }
  return finishPdf(output, password)
}
