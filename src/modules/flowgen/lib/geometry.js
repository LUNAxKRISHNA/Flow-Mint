/** Keep a field of the given size inside the canvas. */
export function clampToCanvas({ x, y }, { width, height }, canvas) {
  return {
    x: Math.max(0, Math.min(canvas.w - width, x)),
    y: Math.max(0, Math.min(canvas.h - height, y)),
  }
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
