import { toSvgPath } from "@/shared/qr/path"
import { placeMark } from "./watermark"

/**
 * Prepare images and shapes, so that they can be drawn on any canvas.
 * @returns {Promise<(ctx: Object, drawing: Object, place: { x: number, y: number, scale: number, angle: number }) => void>}
 *   `x` and `y` are its middle, and `angle` is clockwise
 */
export async function drawingPainter(drawings) {
  const pictures = new Map()
  for (const drawing of drawings) {
    if (!pictures.has(drawing)) pictures.set(drawing, drawing.image ? await createImageBitmap(drawing.image.blob) : new Path2D(toSvgPath(drawing.commands)))
  }
  return (ctx, drawing, { x, y, scale, angle }) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate((angle * Math.PI) / 180)
    ctx.scale(scale, scale)
    ctx.translate(-drawing.w / 2, -drawing.h / 2)
    ctx.globalAlpha = drawing.opacity ?? 1
    if (drawing.image) {
      ctx.imageSmoothingQuality = "high"
      ctx.drawImage(pictures.get(drawing), 0, 0, drawing.w, drawing.h)
    } else {
      ctx.fillStyle = drawing.color
      ctx.fill(pictures.get(drawing), "evenodd")
    }
    ctx.restore()
  }
}

/**
 * Prepare a watermark from `readMark`, so that it can be drawn on any canvas. Same place as `placeMark`
 * gives the preview. Also works in a background worker.
 * @returns {Promise<(ctx: Object, page: { w: number, h: number }, scale?: number) => void>} `scale` is in px per unit of the page
 */
export async function markDrawer(mark) {
  if (!mark) return () => {}
  const draw = await drawingPainter([mark])
  return (ctx, page, scale = 1) => {
    ctx.save()
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    draw(ctx, mark, { ...placeMark(mark, page), angle: -mark.angle })
    ctx.restore()
  }
}
