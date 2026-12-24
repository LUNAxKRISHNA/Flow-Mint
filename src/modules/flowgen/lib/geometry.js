export const CANVAS_MARGIN = 40 // px around the template in the editor

/** Zoom at which the whole width of the canvas is in view. Never enlarges it. */
export function fitZoom(viewWidth, canvasWidth) {
  const zoom = Math.floor(((viewWidth - 2 * CANVAS_MARGIN) / canvasWidth) * 100) / 100
  return Math.min(1, Math.max(0.3, zoom))
}

/** The next multiple of 10% in the given direction, from 50% (or `fit`, if that is less) to 200%. */
export function stepZoom(zoom, direction, fit) {
  const tenths = Math.round(zoom * 100) / 10
  const next = (direction > 0 ? Math.floor(tenths) + 1 : Math.ceil(tenths) - 1) / 10
  return Math.min(2, Math.max(Math.min(0.5, fit), next))
}

/** Keep a field of the given size inside the canvas. */
export function clampToCanvas({ x, y }, { width, height }, canvas) {
  return {
    x: Math.max(0, Math.min(canvas.w - width, x)),
    y: Math.max(0, Math.min(canvas.h - height, y)),
  }
}

export const MIN_FIELD = { width: 60, height: 24 }

/** Make a field no larger than the canvas, and keep it inside. */
export function fitToCanvas(field, canvas) {
  const width = Math.min(field.width, canvas.w)
  const height = Math.min(field.height, canvas.h)
  return { ...field, width, height, ...clampToCanvas(field, { width, height }, canvas) }
}

/**
 * Drag one corner of a field by (dx, dy). The opposite corner stays where it is, and the
 * dragged one stops at the edge of the canvas.
 * @param {"tl" | "tr" | "bl" | "br"} corner
 */
export function resizeField(field, corner, dx, dy, canvas) {
  const { x, y, width, height } = fitToCanvas(field, canvas)
  let [left, right, top, bottom] = [x, x + width, y, y + height]
  if (corner.endsWith("l")) left = Math.max(0, Math.min(right - MIN_FIELD.width, left + dx))
  else right = Math.min(canvas.w, Math.max(left + MIN_FIELD.width, right + dx))
  if (corner.startsWith("t")) top = Math.max(0, Math.min(bottom - MIN_FIELD.height, top + dy))
  else bottom = Math.min(canvas.h, Math.max(top + MIN_FIELD.height, bottom + dy))
  return { x: left, y: top, width: right - left, height: bottom - top }
}

/**
 * Pull a field onto the centre lines of the canvas when it is within `distance` of them.
 * @returns {{ x: number, y: number, snappedX: boolean, snappedY: boolean }}
 */
export function snapToCentre({ x, y }, { width, height }, canvas, distance) {
  const centreX = (canvas.w - width) / 2
  const centreY = (canvas.h - height) / 2
  const snappedX = Math.abs(x - centreX) <= distance
  const snappedY = Math.abs(y - centreY) <= distance
  return { x: snappedX ? centreX : x, y: snappedY ? centreY : y, snappedX, snappedY }
}
