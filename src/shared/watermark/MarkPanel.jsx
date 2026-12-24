import { useId, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Choice, ColorField, FIELD_CLASS, Group, Slider } from "@/shared/editor/controls"
import { readPhoto } from "@/shared/images/photo"

const KINDS = { none: "None", text: "Text", image: "Image" }
const PLACES = { top: "Top", middle: "Middle", bottom: "Bottom" }

/**
 * Settings of the watermark, for every kind of export.
 * @param {Object} props
 * @param {string} [props.label] - What it goes on
 * @param {string} [props.note]  - What it cannot do
 */
export default function MarkPanel({ settings, label = "On every page", note, onChange }) {
  const id = useId()
  const inputRef = useRef(null)
  const [error, setError] = useState(null)
  const [isReading, setIsReading] = useState(false)
  const { mark, markImage } = settings

  const pickImage = async (file) => {
    if (!file) return
    setError(null)
    setIsReading(true)
    try {
      const image = await readPhoto(file, true)
      onChange({ markImage: { ...image, name: file.name, url: URL.createObjectURL(image.blob) } })
    } catch {
      setError(`“${file.name}” could not be read. Use a PNG, JPG, or WebP image.`)
    } finally {
      setIsReading(false)
    }
  }

  return (
    <Group title="Watermark">
      <Choice label={label} options={KINDS} value={mark} onChange={(value) => onChange({ mark: value })} />
      {mark === "text" && (
        <>
          <div className="space-y-1.5">
            <Label htmlFor={id} className="text-xs">Text</Label>
            <input id={id} value={settings.markText} maxLength={60} autoComplete="off" onChange={(e) => onChange({ markText: e.target.value })} className={FIELD_CLASS} />
          </div>
          <ColorField label="Colour" value={settings.markColor} onChange={(value) => onChange({ markColor: value })} />
        </>
      )}
      {mark === "image" && (
        <div className="space-y-1.5">
          <Button variant="outline" className="h-9 w-full rounded-sm border-foreground/30 bg-card" disabled={isReading} onClick={() => inputRef.current.click()}>
            <span className="truncate">{isReading ? "Reading…" : markImage ? `Replace ${markImage.name}` : "Choose an image"}</span>
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            aria-label="Watermark image"
            className="hidden"
            onChange={(e) => { pickImage(e.target.files[0]); e.target.value = "" }}
          />
          <p role="status" className="text-xs text-red-700">{error}</p>
        </div>
      )}
      {(mark === "text" || (mark === "image" && markImage)) && (
        <>
          <Choice label="Position" options={PLACES} value={settings.markPlace} onChange={(value) => onChange({ markPlace: value })} />
          <Slider label="Size" unit="%" min={10} max={100} value={settings.markSize} onChange={(value) => onChange({ markSize: value })} />
          <Slider label="Angle" unit="°" min={-90} max={90} step={5} value={settings.markAngle} onChange={(value) => onChange({ markAngle: value })} />
          <Slider label="Strength" unit="%" min={5} max={100} step={5} value={settings.markOpacity} onChange={(value) => onChange({ markOpacity: value })} />
        </>
      )}
      {mark !== "none" && note && <p className="text-xs leading-relaxed text-foreground/70">{note}</p>}
    </Group>
  )
}
