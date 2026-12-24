import { useState } from "react"
import { Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import FontOptions from "@/shared/editor/FontOptions"
import FileDrop from "@/shared/files/FileDrop"
import ErrorNote from "@/shared/page/ErrorNote"
import { LEVELS } from "@/shared/qr/code"
import { CORNER_SHAPES, DOT_SHAPES } from "@/shared/qr/design"
import { LogoError, readLogo } from "../lib/logo"
import { Checkbox, Choice, ColorField, FIELD_CLASS, Group, Slider } from "@/shared/editor/controls"

const LEVEL_NAMES = Object.fromEntries(Object.entries(LEVELS).map(([key, { label }]) => [key, label]))
const PRINT_DPI = 300

/** Look of the codes. `onChange(changes)` gets the settings that changed. */
export default function StylePanel({ design, captionColumn, onChange }) {
  const [logoError, setLogoError] = useState(null)
  const [isReading, setIsReading] = useState(false)
  const set = (key) => (value) => onChange({ [key]: value })

  const handleLogo = async (file) => {
    setIsReading(true)
    setLogoError(null)
    try {
      const logo = await readLogo(file)
      onChange({ logo, level: "H" }) // the logo hides part of the code
    } catch (err) {
      if (!(err instanceof LogoError)) console.error("Could not read the logo:", err)
      setLogoError(err instanceof LogoError ? err.message : "This image could not be read. Try again.")
    } finally {
      setIsReading(false)
    }
  }

  return (
    <>
      <Group title="Colour">
        <ColorField label="Code" value={design.color} onChange={set("color")} />
        <Checkbox label="Other colour for the corners" checked={design.cornerColor !== null} onChange={(isOn) => onChange({ cornerColor: isOn ? design.color : null })} />
        {design.cornerColor !== null && <ColorField label="Corners" value={design.cornerColor} onChange={set("cornerColor")} />}
        <Checkbox label="Transparent background" checked={design.background === null} onChange={(isOn) => onChange({ background: isOn ? null : "#ffffff" })} />
        {design.background === null
          ? <p className="text-xs leading-relaxed text-foreground/70">Place the code on a light surface, or phones cannot read it.</p>
          : <ColorField label="Background" value={design.background} onChange={set("background")} />}
      </Group>

      <Group title="Shape">
        <Choice label="Squares" options={DOT_SHAPES} value={design.dots} onChange={set("dots")} />
        <Choice label="Corners" options={CORNER_SHAPES} value={design.corners} onChange={set("corners")} />
      </Group>

      <Group title="Logo">
        {logoError && <ErrorNote>{logoError}</ErrorNote>}
        {design.logo ? (
          <>
            <div className="flex items-center gap-3">
              <img src={design.logo.src} alt="Your logo" className="h-12 w-12 shrink-0 rounded-sm border border-foreground/20 bg-white object-contain p-1" />
              <Button variant="outline" size="sm" onClick={() => onChange({ logo: null })}><Trash2 /> Remove</Button>
            </div>
            <Slider label="Size" unit="%" min={10} max={45} value={design.logoSize} onChange={set("logoSize")} />
            <Slider label="Space around it" min={0} max={3} step={0.5} value={design.logoSpace} onChange={set("logoSpace")} />
          </>
        ) : (
          <FileDrop
            className="p-4 sm:p-5"
            accept="image/*"
            title="Drop a logo here, or click to browse"
            hint="PNG, JPG, WebP, or SVG. It goes in the middle."
            busy={isReading ? "Opening the image" : null}
            onFile={handleLogo}
          />
        )}
      </Group>

      <Group title="Caption">
        {captionColumn ? (
          <p className="text-xs leading-relaxed text-foreground/70">The text comes from the column <strong>{captionColumn}</strong>.</p>
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor="caption" className="text-xs">Text below the code</Label>
            <Input id="caption" value={design.caption} maxLength={80} placeholder="Scan to register" onChange={(e) => onChange({ caption: e.target.value })} className="h-9 rounded-sm border-foreground/30 bg-card px-2 text-sm" />
          </div>
        )}
        {(captionColumn || design.caption) && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="caption-font" className="text-xs">Font</Label>
              <select id="caption-font" value={design.captionFont} onChange={(e) => onChange({ captionFont: e.target.value })} className={FIELD_CLASS}><FontOptions /></select>
            </div>
            <Slider label="Text size" unit="%" min={3} max={14} step={0.5} value={design.captionSize} onChange={set("captionSize")} />
            <ColorField label="Text colour" value={design.captionColor} onChange={set("captionColor")} />
          </>
        )}
      </Group>

      <Group title="Size and safety">
        <Slider label="Width" unit=" px" min={200} max={4000} step={100} value={design.width} onChange={set("width")} />
        <p className="text-xs text-foreground/70">Prints {((design.width / PRINT_DPI) * 2.54).toFixed(1)} cm wide at full quality.</p>
        <Slider label="Empty margin" unit=" squares" min={0} max={10} value={design.margin} onChange={set("margin")} />
        <Choice label="Error correction" options={LEVEL_NAMES} value={design.level} onChange={set("level")} />
        <p className="text-xs leading-relaxed text-foreground/70">{LEVELS[design.level].detail}. Higher levels need more squares.</p>
      </Group>
    </>
  )
}
