import { transform } from "@/shared/qr/path"
import { UNITS } from "./items"

export const LINE_HEIGHT = 1.25 // text sizes
const BASELINE = 0.95 // text sizes below the top of a line
const ALIGN = { left: 0, center: 0.5, right: 1 }

/** Break one paragraph into lines. A word that is too long for a line is broken as well. */
function wrapLine(text, wrap, measure) {
  if (measure(text) <= wrap) return [text]
  const lines = []
  let line = ""
  const add = (part) => {
    if (measure((line + part).trimEnd()) > wrap) return false
    line += part
    return true
  }
  for (const word of text.split(/(?<=\s)/)) {
    if (add(word)) continue
    if (line.trim()) lines.push(line.trimEnd())
    line = ""
    if (add(word)) continue
    for (const letter of word) {
      if (add(letter)) continue
      if (line) lines.push(line)
      line = letter
    }
  }
  return [...lines, line.trimEnd()]
}

/**
 * Draw a text as shapes, so that every script works and no font has to be in the PDF.
 * @param {{ text: string, wrap: number, align: string, color: string }} item
 * @param {(text: string) => number} measure - Width of a line, in text sizes
 * @param {(text: string) => { commands: Array, left: number }} outline
 * @returns {{ w: number, h: number, room: number, commands: Array, color: string }}
 */
export function drawText({ text, wrap, align, color }, measure, outline) {
  const lines = text.split("\n").flatMap((line) => wrapLine(line, wrap, measure))
  const widths = lines.map(measure)
  const w = Math.max(0.3, ...widths)
  return {
    w: w * UNITS,
    h: lines.length * LINE_HEIGHT * UNITS,
    room: UNITS, // some letters reach outside of their line
    color,
    commands: lines.flatMap((line, i) => {
      if (!line.trim()) return []
      const { commands, left } = outline(line)
      return transform(commands, UNITS, ((w - widths[i]) * ALIGN[align] + left) * UNITS, (i * LINE_HEIGHT + BASELINE) * UNITS)
    }),
  }
}
