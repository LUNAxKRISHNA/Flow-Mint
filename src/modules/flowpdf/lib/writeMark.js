import { concatTransformationMatrix, drawObject, popGraphicsState, pushGraphicsState } from "@cantoo/pdf-lib"
import { toPdfPath } from "@/shared/qr/path"
import { placeMark } from "@/shared/watermark/watermark"

/**
 * Stores drawings in a PDF, each of them once, to use them on any number of pages.
 * A drawing fills a box of `w` by `h`, and is an `image`, or `commands` with a `color`.
 * `room` is how far it can reach outside of the box.
 * @param {import("@cantoo/pdf-lib").PDFDocument} pdf
 * @returns {(drawing: Object) => Promise<(node: Object, place: { x: number, y: number, scale: number, angle: number }) => Array>}
 *   Operators that draw it on a page of `node`. `x` and `y` are its middle from the bottom left, and
 *   `angle` is in degrees, up to the right.
 */
export function drawingStore(pdf) {
  const stored = new Map()

  const store = async ({ w, h, commands, color, image, opacity = 1, room = 0 }) => {
    const resources = { ExtGState: { See: { Type: "ExtGState", ca: opacity, CA: opacity } } }
    let content
    if (image) {
      const bytes = new Uint8Array(await image.blob.arrayBuffer())
      const embedded = await (image.blob.type === "image/jpeg" ? pdf.embedJpg(bytes) : pdf.embedPng(bytes))
      await embedded.embed()
      resources.XObject = { Image: embedded.ref }
      content = `${w} 0 0 ${-h} 0 ${h} cm /Image Do`
    } else {
      const rgb = [1, 3, 5].map((at) => Number((Number.parseInt(color.slice(at, at + 2), 16) / 255).toFixed(4)))
      content = `${rgb.join(" ")} rg\n${toPdfPath(commands)}\nf*`
    }
    return pdf.context.register(pdf.context.flateStream(`/See gs ${content}`, {
      Type: "XObject", Subtype: "Form", BBox: [-room, -room, w + room, h + room], Resources: resources,
    }))
  }

  return async (drawing) => {
    if (!stored.has(drawing)) stored.set(drawing, await store(drawing))
    const form = stored.get(drawing)
    const { w, h } = drawing
    return (node, { x, y, scale, angle }) => {
      const turn = (angle * Math.PI) / 180
      // The drawing counts down from the top, and the page up from the bottom
      const [a, b] = [scale * Math.cos(turn), scale * Math.sin(turn)]
      const [c, d] = [b, -a]
      return [
        pushGraphicsState(),
        concatTransformationMatrix(a, b, c, d, x - (a * w + c * h) / 2, y - (b * w + d * h) / 2),
        drawObject(node.newXObject("Mark", form)),
        popGraphicsState(),
      ]
    }
  }
}

/**
 * Prepare a watermark for any page.
 * @param {ReturnType<typeof drawingStore>} drawingOf
 * @param {Object | null} mark - From `readMark`
 * @returns {Promise<(node: Object, place: { x: number, y: number, w: number, h: number }) => Array>}
 *   `place` is the area of the page, from the bottom left.
 */
export async function storeMark(drawingOf, mark) {
  if (!mark) return () => []
  const draw = await drawingOf(mark)
  return (node, place) => {
    const { x, y, scale } = placeMark(mark, place)
    return draw(node, { x: place.x + x, y: place.y + place.h - y, scale, angle: mark.angle })
  }
}

/**
 * Prepare what the user added to one page.
 * @param {ReturnType<typeof drawingStore>} drawingOf
 * @param {Object[]} [items] - From `placeItem`
 * @returns {Promise<Function>} Like `storeMark`, but it also needs how much larger than itself the page is
 */
export async function storeItems(drawingOf, items = []) {
  const draws = []
  for (const item of items) draws.push({ item, draw: await drawingOf(item.drawing) })
  return (node, place, factor) => draws.flatMap(({ item, draw }) => draw(node, {
    x: place.x + item.x * factor, y: place.y + place.h - item.y * factor, scale: item.scale * factor, angle: -item.angle,
  }))
}
