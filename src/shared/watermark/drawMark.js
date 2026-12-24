import { toSvgPath } from "@/shared/qr/path"
import { placeMark } from "./watermark"

/**
 * Prepare a watermark from `readMark`, so that it can be drawn on any canvas. Same place as `placeMark`
 * gives the preview. Also works in a background worker.
 * @returns {Promise<(ctx: Object, page: { w: number, h: number }, scale?: number) => void>} `scale` is in px per unit of the page
 */
export async function markDrawer(mark) {
  if (!mark) return () => {}
  const picture = mark.image ? await createImageBitmap(mark.image.blob) : new Path2D(toSvgPath(mark.commands))
  return (ctx, page, scale = 1) => {
    const place = placeMark(mark, page)
    ctx.save()
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.translate(place.x, place.y)
    ctx.rotate((-mark.angle * Math.PI) / 180)
    ctx.scale(place.scale, place.scale)
    ctx.translate(-mark.w / 2, -mark.h / 2)
    ctx.globalAlpha = mark.opacity
    if (mark.image) {
      ctx.imageSmoothingQuality = "high"
      ctx.drawImage(picture, 0, 0, mark.w, mark.h)
    } else {
      ctx.fillStyle = mark.color
      ctx.fill(picture, "evenodd")
    }
    ctx.restore()
  }
}
