import { useCallback, useEffect, useMemo, useState } from "react"
import { isCaptionFontReady, loadCaptionFont, measureText, outlineText } from "@/shared/qr/outlineText"
import { drawText } from "./drawText"

const MOST_CACHED = 500

const texts = new Map() // everything that changes how a text looks → its drawing
const images = new WeakMap()

const styleOf = ({ isBold, isItalic }) => ({ weight: isBold ? 700 : 400, isItalic })

function draw(item) {
  if (item.kind !== "text") {
    const { image } = item
    // One drawing per image, so that an export stores it once
    if (!images.has(image)) images.set(image, { w: image.w, h: image.h, image })
    return images.get(image)
  }
  const { text, font, isBold, isItalic, align, color, wrap } = item
  const key = JSON.stringify([text, font, isBold, isItalic, align, color, wrap])
  if (!texts.has(key)) {
    const style = styleOf(item)
    if (texts.size >= MOST_CACHED) texts.delete(texts.keys().next().value)
    texts.set(key, drawText(item, (line) => measureText(line, font, style), (line) => outlineText(line, font, style)))
  }
  return texts.get(key)
}

/** The size of a text while it is typed, without drawing it. In units of a drawing. */
export function measureItem(item) {
  const style = styleOf(item)
  const { w, h } = drawText(item, (line) => measureText(line, item.font, style), () => ({ commands: [], left: 0 }))
  return { w, h }
}

/**
 * How to draw what was added to the pages.
 * @returns {(item: Object) => Object} It changes once a font is there, so that everything is drawn again
 */
export function useDrawings(pages) {
  const [version, setVersion] = useState(0)
  // The same for as long as no text or font changes
  const needed = useMemo(() => JSON.stringify(pages.flatMap(({ items = [] }) => (
    items.filter((item) => item.kind === "text").map((item) => [item.font, styleOf(item), item.text])
  ))), [pages])

  useEffect(() => {
    const missing = JSON.parse(needed).filter(([font, style, text]) => !isCaptionFontReady(font, text, style))
    if (!missing.length) return
    let active = true
    Promise.all(missing.map(([font, style, text]) => loadCaptionFont(font, text, style))).then(() => {
      texts.clear()
      if (active) setVersion((prev) => prev + 1)
    })
    return () => { active = false }
  }, [needed])

  return useCallback((item) => {
    void version
    return draw(item)
  }, [version])
}
