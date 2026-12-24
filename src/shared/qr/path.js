/**
 * Shapes as lists of commands: ["M", x, y], ["L", x, y], ["C", x1, y1, x2, y2, x, y], ["Z"].
 * One list becomes SVG, canvas, and PDF, so every file looks the same.
 */

const K = 0.5523 // length of the handles that make four curves look like a circle

export function rect(x, y, w, h) {
  return [["M", x, y], ["L", x + w, y], ["L", x + w, y + h], ["L", x, y + h], ["Z"]]
}

/** A closed shape with rounded corners. The radius is limited to half of each side. */
export function polygon(points, radius = 0) {
  if (radius === 0) return [...points.map(([x, y], i) => [i ? "L" : "M", x, y]), ["Z"]]

  const commands = []
  points.forEach(([x, y], i) => {
    const [px, py] = points.at(i - 1)
    const [nx, ny] = points[(i + 1) % points.length]
    const before = Math.hypot(px - x, py - y)
    const after = Math.hypot(nx - x, ny - y)
    const r = Math.min(radius, before / 2, after / 2)
    const [ax, ay] = [((px - x) / before) * r, ((py - y) / before) * r]
    const [bx, by] = [((nx - x) / after) * r, ((ny - y) / after) * r]
    commands.push(
      [i ? "L" : "M", x + ax, y + ay],
      ["C", x + ax * (1 - K), y + ay * (1 - K), x + bx * (1 - K), y + by * (1 - K), x + bx, y + by]
    )
  })
  return [...commands, ["Z"]]
}

export function roundedSquare(x, y, size, radius) {
  return polygon([[x, y], [x + size, y], [x + size, y + size], [x, y + size]], radius)
}

/**
 * The outline of every connected area of filled squares. Neighbouring squares share one shape,
 * which leaves no thin lines between them. Squares that only touch at a corner stay apart.
 */
export function outlineCells(isFilled, size, radius = 0) {
  const edges = new Map() // start "x,y" → directions that leave it, with the filled side on the right
  const add = (x, y, dx, dy) => {
    const key = `${x},${y}`
    if (!edges.has(key)) edges.set(key, [])
    edges.get(key).push([dx, dy])
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!isFilled(x, y)) continue
      if (!isFilled(x, y - 1)) add(x, y, 1, 0)
      if (!isFilled(x + 1, y)) add(x + 1, y, 0, 1)
      if (!isFilled(x, y + 1)) add(x + 1, y + 1, -1, 0)
      if (!isFilled(x - 1, y)) add(x, y + 1, 0, -1)
    }
  }

  const commands = []
  for (const [key, starts] of edges) {
    while (starts.length) {
      const [startX, startY] = key.split(",").map(Number)
      let [x, y] = [startX, startY]
      let [dx, dy] = starts.pop()
      const first = [dx, dy]
      const corners = []
      for (;;) {
        x += dx
        y += dy
        const isClosed = x === startX && y === startY
        const options = edges.get(`${x},${y}`)
        // Where two squares touch at a corner, turn right to stay on the same one
        const right = options.findIndex(([ox, oy]) => ox === -dy && oy === dx)
        if (isClosed && !(right >= 0 && (first[0] !== -dy || first[1] !== dx))) {
          if (first[0] !== dx || first[1] !== dy) corners.push([x, y])
          break
        }
        const [next] = options.splice(Math.max(right, 0), 1)
        if (next[0] !== dx || next[1] !== dy) corners.push([x, y])
        ;[dx, dy] = next
      }
      commands.push(...polygon(corners, radius))
    }
  }
  return commands
}

/** Scale, then move. */
export function transform(commands, scale, dx, dy) {
  return commands.map(([op, ...values]) => [op, ...values.map((value, i) => value * scale + (i % 2 ? dy : dx))])
}

const round = (value) => Math.round(value * 100) / 100

export function toSvgPath(commands) {
  return commands.map(([op, ...values]) => op + values.map(round).join(" ")).join("")
}

const PDF_OPERATORS = { M: "m", L: "l", C: "c", Z: "h" }

export function toPdfPath(commands) {
  return commands.map(([op, ...values]) => [...values.map(round), PDF_OPERATORS[op]].join(" ")).join("\n")
}
