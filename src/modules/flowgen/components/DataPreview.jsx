import { useEffect, useRef } from "react"
import { drawFields, loadFonts } from "../lib/BulkEngine"

const SCALE = 2 // same as exports

/** One CSV row drawn over the template by the export code, so it matches the exported file. */
export default function DataPreview({ row, placeholders, mappings, canvasSize }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    let active = true
    loadFonts([row], placeholders, mappings).then(() => {
      if (!active) return
      const ctx = canvasRef.current.getContext("2d", { willReadFrequently: true }) // same as exports
      ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0)
      ctx.clearRect(0, 0, canvasSize.w, canvasSize.h)
      drawFields(ctx, placeholders, row, mappings)
    })
    return () => { active = false }
  }, [row, placeholders, mappings, canvasSize])

  return (
    <canvas
      ref={canvasRef}
      width={canvasSize.w * SCALE}
      height={canvasSize.h * SCALE}
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  )
}
