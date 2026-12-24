import { Choice, Group } from "@/shared/editor/controls"
import { IMAGE_TYPES, imageSize } from "../lib/images"

const TYPES = Object.fromEntries(Object.entries(IMAGE_TYPES).map(([key, { label }]) => [key, label]))
const SHARPNESS = { 96: "Screen", 150: "Sharp", 300: "Print" }

/** Settings of exported images. `page` is the one in the preview, to show its size. */
export default function ImagePanel({ settings, page, onChange }) {
  const { imageType, imageDpi } = settings
  const size = page && imageSize(page, imageDpi)
  return (
    <Group title="Images">
      <Choice label="Format" options={TYPES} value={imageType} onChange={(value) => onChange({ imageType: value })} />
      <p className="text-xs leading-relaxed text-foreground/70">
        {imageType === "jpg" ? "Small files, good for photos and scans." : "Every detail stays, good for text and drawings. Files are larger."}
      </p>
      <Choice label="Sharpness" options={SHARPNESS} value={String(imageDpi)} onChange={(value) => onChange({ imageDpi: Number(value) })} />
      {size && (
        <p role="status" className="text-xs leading-relaxed text-foreground/70">
          This page: {size.w} × {size.h} px.{size.isReduced && " It is too large for more."}
        </p>
      )}
    </Group>
  )
}
