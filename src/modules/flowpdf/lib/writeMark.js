import { concatTransformationMatrix, drawObject, popGraphicsState, pushGraphicsState } from "@cantoo/pdf-lib"
import { toPdfPath } from "@/shared/qr/path"
import { placeMark } from "@/shared/watermark/watermark"

/**
 * Store a watermark in a PDF once, to draw it on any number of pages.
 * @param {import("@cantoo/pdf-lib").PDFDocument} pdf
 * @param {Object | null} mark - From `readMark`
 * @returns {Promise<(node: Object, place: { x: number, y: number, w: number, h: number }) => Array>}
 *   Operators that draw it on a page of `node`. `place` is the area of the page, from the bottom left.
 */
export async function storeMark(pdf, mark) {
  if (!mark) return () => []
  const { w, h, commands, color, image, opacity } = mark
  const resources = { ExtGState: { See: { Type: "ExtGState", ca: opacity, CA: opacity } } }
  let drawing
  if (image) {
    const stored = await pdf.embedPng(new Uint8Array(await image.blob.arrayBuffer()))
    await stored.embed()
    resources.XObject = { Image: stored.ref }
    drawing = `${w} 0 0 ${-h} 0 ${h} cm /Image Do`
  } else {
    const rgb = [1, 3, 5].map((at) => Number((Number.parseInt(color.slice(at, at + 2), 16) / 255).toFixed(4)))
    drawing = `${rgb.join(" ")} rg\n${toPdfPath(commands)}\nf*`
  }
  const form = pdf.context.register(pdf.context.flateStream(`/See gs ${drawing}`, {
    Type: "XObject", Subtype: "Form", BBox: [0, 0, w, h], Resources: resources,
  }))

  const turn = (mark.angle * Math.PI) / 180
  return (node, place) => {
    const { x, y, scale } = placeMark(mark, place)
    // The drawing counts down from the top, and the page up from the bottom
    const [a, b] = [scale * Math.cos(turn), scale * Math.sin(turn)]
    const [c, d] = [b, -a]
    const [middleX, middleY] = [place.x + x, place.y + place.h - y]
    return [
      pushGraphicsState(),
      concatTransformationMatrix(a, b, c, d, middleX - (a * w + c * h) / 2, middleY - (b * w + d * h) / 2),
      drawObject(node.newXObject("Mark", form)),
      popGraphicsState(),
    ]
  }
}
