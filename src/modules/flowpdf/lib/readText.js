const BOLD = /bold|black|heavy/i

/** For opening a PDF, so that the names of its fonts are known. They tell which text is bold. */
export const WITH_FONT_NAMES = { fontExtraProperties: true }

/** Plain letters and single spaces. Some files store Arabic letters by shape, which nothing can search. */
const clean = (text) => text
  .replace(/[\ufb50-\ufdff\ufe70-\ufefc]+/g, (shapes) => shapes.normalize("NFKC"))
  .replace(/[\s\p{Cc}]+/gu, " ")
  .trim()

/** Whether a font is bold. pdfjs only knows once the page has been prepared for drawing. */
function isBoldFont(page, fontName) {
  if (!page.commonObjs.has(fontName)) return false
  const font = page.commonObjs.get(fontName)
  return BOLD.test(font?.name ?? "")
}

/** What was filled in to a form field, or "". */
function fieldText({ fieldType, checkBox, radioButton, fieldValue, exportValue, buttonValue, options }) {
  if (fieldType === "Btn") {
    if (!checkBox && !radioButton) return ""
    return fieldValue && fieldValue === (checkBox ? exportValue : buttonValue) ? "[x]" : "[ ]"
  }
  if (fieldType !== "Tx" && fieldType !== "Ch") return ""
  return clean([fieldValue ?? ""].flat().map((value) => options?.find((option) => option.exportValue === value)?.displayValue ?? value).join(", "))
}

/**
 * Every piece of text on a page, with its place in pt from the top left as people see the page.
 * @param {Object} page - From pdfjs, opened `WITH_FONT_NAMES`
 * @param {number} rotation - Clockwise, in degrees
 * @returns {Promise<{ w: number, h: number, items: { text: string, x: number, y: number, w: number,
 *   size: number, angle: number, isBold: boolean, isRtl: boolean }[] }>} `y` is where the letters stand
 */
export async function readText(page, rotation) {
  const viewport = page.getViewport({ scale: 1, rotation })
  const [ma, mb, mc, md, me, mf] = viewport.transform
  const toPage = (x, y) => [ma * x + mc * y + me, mb * x + md * y + mf]
  const { items: pieces } = await page.getTextContent()
  const items = []
  if (pieces.some(({ str }) => str.trim())) {
    try {
      await page.getOperatorList({ intent: "print" }) // loads the fonts
    } catch (err) {
      console.warn("Could not load the fonts of a page:", err)
    }
  }
  for (const { str, transform: [a, b, c, d, e, f], width, dir, fontName } of pieces) {
    const text = clean(str)
    const [x, y] = toPage(e, f)
    // Outside the visible area, so nobody sees it on the page
    if (!text || x < -1 || y < -1 || x > viewport.width + 1 || y > viewport.height + 1) continue
    const angle = Math.round((Math.atan2(mb * a + md * b, ma * a + mc * b) * 180) / Math.PI)
    items.push({ text, x, y, w: width, size: Math.hypot(c, d), angle: (angle + 360) % 360, isBold: isBoldFont(page, fontName), isRtl: dir === "rtl" })
  }

  // Filled-in fields are not part of the text of the page
  const sizes = items.map(({ size }) => size).sort((p, q) => p - q)
  const usual = sizes[sizes.length >> 1] ?? 10
  for (const annotation of await page.getAnnotations({ intent: "print" })) {
    const text = annotation.subtype === "Widget" && !annotation.hidden ? fieldText(annotation) : ""
    if (!text) continue
    const [x1, y1] = toPage(annotation.rect[0], annotation.rect[1])
    const [x2, y2] = toPage(annotation.rect[2], annotation.rect[3])
    const h = Math.abs(y2 - y1)
    // The first line of a tall field starts at its top
    const y = h > 3 * usual ? Math.min(y1, y2) + usual : (y1 + y2) / 2 + usual * 0.35
    items.push({ text, x: Math.min(x1, x2), y, w: Math.min(Math.abs(x2 - x1), text.length * usual * 0.5), size: usual, angle: 0, isBold: false, isRtl: false })
  }
  page.cleanup()
  return { w: viewport.width, h: viewport.height, items }
}
