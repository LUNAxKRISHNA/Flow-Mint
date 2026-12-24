import { backgroundShape } from "./drawing"
import { toPdfPath, toSvgPath } from "./path"

const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])

/** The shapes of a drawing from back to front. The logo goes on top of them. */
export const layers = (drawing) => (drawing.background ? [backgroundShape(drawing), ...drawing.shapes] : drawing.shapes)

export function toSvg(drawing) {
  const { width, height, logo } = drawing
  const paths = layers(drawing).map(({ commands, color }) => `<path fill="${escape(color)}" fill-rule="evenodd" d="${toSvgPath(commands)}"/>`)
  const image = logo ? `<image x="${logo.x}" y="${logo.y}" width="${logo.w}" height="${logo.h}" href="${escape(logo.src)}"/>` : ""
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${paths.join("")}${image}</svg>`
}

/**
 * Draw on a canvas that has the size of the drawing.
 * @param {HTMLImageElement | null} logoImage - The logo, already loaded.
 */
export function drawOnCanvas(ctx, drawing, logoImage) {
  const { width, height, logo } = drawing
  ctx.clearRect(0, 0, width, height)
  for (const { commands, color } of layers(drawing)) {
    ctx.fillStyle = color
    ctx.fill(new Path2D(toSvgPath(commands)), "evenodd")
  }
  if (logo && logoImage) {
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(logoImage, logo.x, logo.y, logo.w, logo.h)
  }
}

const PT_PER_PX = 72 / 300 // prints at 300 px per inch

/** One page for `shapesToPdf`. PDF counts from the bottom, so the drawing is flipped. */
export function toPdfPage(drawing) {
  const { width, height, logo } = drawing
  const paint = (hex) => [1, 3, 5].map((at) => (parseInt(hex.slice(at, at + 2), 16) / 255).toFixed(4)).join(" ")
  const content = [
    `${PT_PER_PX} 0 0 ${-PT_PER_PX} 0 ${height * PT_PER_PX} cm`,
    ...layers(drawing).map(({ commands, color }) => `${paint(color)} rg\n${toPdfPath(commands)}\nf*`),
    ...(logo ? [`q ${logo.w} 0 0 ${-logo.h} ${logo.x} ${logo.y + logo.h} cm /Im0 Do Q`] : []),
  ].join("\n")
  return { w: width * PT_PER_PX, h: height * PT_PER_PX, content }
}
