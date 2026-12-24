import { useEffect, useMemo, useState } from "react"
import { loadCaptionFont, outlineText } from "@/shared/qr/outlineText"
import { readMark } from "./watermark"

const FONT = "Space Grotesk"

/** The watermark of the settings, ready to draw. Text becomes shapes, so every script works. */
export function useMark(settings) {
  const [fontVersion, setFontVersion] = useState(0)
  const isText = settings.mark === "text"
  useEffect(() => {
    if (!isText) return
    let active = true
    loadCaptionFont(FONT, settings.markText).then(() => { if (active) setFontVersion((version) => version + 1) })
    return () => { active = false }
  }, [isText, settings.markText])

  const { mark, markText, markColor, markImage, markSize, markAngle, markOpacity, markPlace } = settings
  // `fontVersion` draws the text again once the font is there
  return useMemo(
    () => {
      void fontVersion
      return readMark({ mark, markText, markColor, markImage, markSize, markAngle, markOpacity, markPlace }, (text) => outlineText(text, FONT))
    },
    [mark, markText, markColor, markImage, markSize, markAngle, markOpacity, markPlace, fontVersion]
  )
}
