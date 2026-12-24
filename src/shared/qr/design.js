/** Look of a code. Sizes marked % are parts of the width of the code. */
export const DEFAULT_DESIGN = {
  color: "#1a1a1a",
  cornerColor: null, // null follows `color`
  background: "#ffffff", // null is transparent
  dots: "square", // key of DOT_SHAPES
  corners: "square", // key of CORNER_SHAPES
  logo: null, // { src, w, h }
  logoSize: 22, // %
  logoSpace: 1, // empty squares around the logo
  caption: "",
  captionFont: "Space Grotesk",
  captionSize: 7, // %
  captionColor: "#1a1a1a",
  width: 1000, // px
  margin: 4, // squares
  level: "M", // key of LEVELS
}

export const DOT_SHAPES = { square: "Square", rounded: "Rounded", round: "Dots" }
export const CORNER_SHAPES = { square: "Square", rounded: "Rounded", round: "Round" }

const MOST_SQUARES = 77 // at 3 cm wide, more would be smaller than phones read easily

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** The box in the middle that the logo needs, in squares, or null. */
export function logoBox({ logo, logoSize, logoSpace }, size) {
  if (!logo) return null
  const longest = Math.max(logo.w, logo.h)
  const room = size - 16 // the corners take 8 squares on each side
  const side = Math.min((size * logoSize) / 100, room - 2 * logoSpace)
  const w = (side * logo.w) / longest
  const h = (side * logo.h) / longest
  return {
    x: (size - w) / 2, y: (size - h) / 2, w, h,
    space: logoSpace,
    covered: ((w + 2 * logoSpace) * (h + 2 * logoSpace)) / size ** 2,
  }
}

/**
 * Reasons why phones may not read a design.
 * @param {number} size - Squares along one side of the code.
 * @returns {{ id: string, text: string }[]}
 */
export function checkDesign(design, size) {
  const warnings = []
  const warn = (id, text) => warnings.push({ id, text })

  const paper = luminance(design.background ?? "#ffffff") // transparent codes are meant for light surfaces
  const inks = [design.color, design.cornerColor ?? design.color].map(luminance)
  if (inks.some((ink) => ink > paper)) {
    warn("inverted", "The code is lighter than its background. Many phones only read dark codes on a light background.")
  } else if (inks.some((ink) => (paper + 0.05) / (ink + 0.05) < 4.5)) {
    warn("contrast", "The colours are too close. Make the code darker or the background lighter.")
  }

  if (design.margin < 4) warn("margin", "The empty margin is narrow. Use 4 or more, so that phones can find the code.")

  const logo = logoBox(design, size)
  if (logo?.covered > 0.15) {
    warn("logo", `The logo covers ${Math.round(logo.covered * 100)}% of the code. Make it smaller, or reduce the space around it.`)
  }
  if (logo && !["Q", "H"].includes(design.level)) {
    warn("level", "A code with a logo needs high error correction, because the logo hides part of it.")
  }

  if (size > MOST_SQUARES) warn("dense", "This much content makes very small squares. Shorten it, or print the code wider than 3 cm.")
  return warnings
}
