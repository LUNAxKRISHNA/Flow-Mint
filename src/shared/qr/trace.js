/** Drop points that are closer than `tolerance` to a straight line between their neighbours. */
function simplify(points, tolerance) {
  const keep = new Uint8Array(points.length)
  keep[0] = keep[points.length - 1] = 1
  const ranges = [[0, points.length - 1]]
  while (ranges.length) {
    const [from, to] = ranges.pop()
    const [ax, ay] = points[from]
    const [bx, by] = points[to]
    const length = Math.hypot(bx - ax, by - ay)
    let farthest = 0
    let at = -1
    for (let i = from + 1; i < to; i++) {
      const [x, y] = points[i]
      const distance = length ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length : Math.hypot(x - ax, y - ay)
      if (distance > farthest) { farthest = distance; at = i }
    }
    if (farthest > tolerance) {
      keep[at] = 1
      ranges.push([from, at], [at, to])
    }
  }
  return points.filter((_, i) => keep[i])
}

/**
 * Outline what is drawn in an image, as closed shapes for the even-odd rule. The soft edge
 * of drawn text shows where between two pixels the outline runs, so it is much finer than a pixel.
 *
 * @param {(x: number, y: number) => number} alpha - 0 to 255; has to be 0 along the border.
 * @returns {[number, number][][]} loops of points, in pixels
 */
export function traceOutline(alpha, width, height, tolerance = 0.08) {
  const HALF = 127.5
  const between = (a, b) => (HALF - a) / (b - a)
  const next = new Map() // key of a crossing → the crossings it joins
  const position = new Map()
  const join = (a, b) => {
    for (const [from, to] of [[a, b], [b, a]]) {
      if (!next.has(from)) next.set(from, [])
      next.get(from).push(to)
    }
  }

  for (let y = 0; y < height - 1; y++) {
    for (let x = 0; x < width - 1; x++) {
      const [tl, tr, bl, br] = [alpha(x, y), alpha(x + 1, y), alpha(x, y + 1), alpha(x + 1, y + 1)]
      const inside = [tl, tr, br, bl].map((value) => value > HALF)
      if (inside.every((value) => value === inside[0])) continue

      // Crossings on the top, right, bottom, and left of this square between four pixels
      const at = (key, px, py) => { position.set(key, [px, py]); return key }
      const top = inside[0] !== inside[1] && at(`h${x},${y}`, x + between(tl, tr), y)
      const right = inside[1] !== inside[2] && at(`v${x + 1},${y}`, x + 1, y + between(tr, br))
      const bottom = inside[3] !== inside[2] && at(`h${x},${y + 1}`, x + between(bl, br), y + 1)
      const left = inside[0] !== inside[3] && at(`v${x},${y}`, x, y + between(tl, bl))

      if (top && right && bottom && left) {
        const isJoined = tl + tr + bl + br > 4 * HALF === inside[0]
        if (isJoined) { join(top, right); join(bottom, left) } else { join(top, left); join(bottom, right) }
      } else {
        join(...[top, right, bottom, left].filter(Boolean))
      }
    }
  }

  const loops = []
  const seen = new Set()
  for (const start of next.keys()) {
    if (seen.has(start)) continue
    const points = []
    let previous = null
    let key = start
    while (!seen.has(key)) {
      seen.add(key)
      points.push(position.get(key))
      const [a, b] = next.get(key)
      const following = a === previous ? b : a
      previous = key
      key = following
    }
    // Split the loop in two, because a line needs two different ends
    const middle = points.length >> 1
    const loop = [
      ...simplify(points.slice(0, middle + 1), tolerance).slice(0, -1),
      ...simplify([...points.slice(middle), points[0]], tolerance).slice(0, -1),
    ]
    if (loop.length > 2) loops.push(loop)
  }
  return loops
}
