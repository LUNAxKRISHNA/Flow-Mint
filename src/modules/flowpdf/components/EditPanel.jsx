import { useId, useRef, useState } from "react"
import { Copy, ImagePlus, RotateCw, Signature, Trash2, Type } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Checkbox, Choice, ColorField, FIELD_CLASS, Group, Slider } from "@/shared/editor/controls"
import FontOptions from "@/shared/editor/FontOptions"
import { readPhoto } from "@/shared/images/photo"
import { TEXT_SIZES } from "../lib/items"

const ALIGN = { left: "Left", center: "Centre", right: "Right" }
const TITLES = { text: "Text", image: "Image", signature: "Signature" }

/**
 * Buttons that add something to the page, and the settings of the selected item.
 * @param {Object} props
 * @param {Object | null} props.item - The selected one
 * @param {number} props.pageWidth   - In pt
 * @param {(content: Object) => void} props.onAdd
 * @param {(changes: Object) => void} props.onChange
 */
export default function EditPanel({ item, pageWidth, onAdd, onSign, onChange, onCopy, onRemove }) {
  const id = useId()
  const inputRef = useRef(null)
  const [error, setError] = useState(null)
  const [isReading, setIsReading] = useState(false)

  const pickImage = async (file) => {
    if (!file) return
    setError(null)
    setIsReading(true)
    try {
      // JPG has no transparent parts, and stays much smaller as JPG
      const image = await readPhoto(file, file.type !== "image/jpeg")
      onAdd({ kind: "image", image: { ...image, name: file.name, url: URL.createObjectURL(image.blob) } })
    } catch {
      setError(`“${file.name}” could not be read. Use a PNG, JPG, or WebP image.`)
    } finally {
      setIsReading(false)
    }
  }

  return (
    <>
      <Group title="Add to this page">
        <div className="grid grid-cols-3 gap-2">
          <AddButton icon={Type} label="Text" onClick={() => onAdd({ kind: "text" })} />
          <AddButton icon={ImagePlus} label={isReading ? "Reading…" : "Image"} disabled={isReading} onClick={() => inputRef.current.click()} />
          <AddButton icon={Signature} label="Signature" onClick={onSign} />
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-label="Image to add"
          className="hidden"
          onChange={(e) => { pickImage(e.target.files[0]); e.target.value = "" }}
        />
        {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
        {!item && <p className="text-xs leading-relaxed text-foreground/70">Then drag it into place, or drag a corner to resize it. Text that is already in the PDF cannot be changed.</p>}
      </Group>

      {item && (
        <Group title={TITLES[item.kind]}>
          {item.kind === "text" ? (
            <>
              <div className="space-y-1.5">
                <Label htmlFor={`${id}-text`} className="text-xs">Text</Label>
                <textarea id={`${id}-text`} value={item.text} maxLength={2000} rows={3} onChange={(e) => onChange({ text: e.target.value })} className={`${FIELD_CLASS} h-auto resize-y py-1.5`} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`${id}-font`} className="text-xs">Font</Label>
                <select id={`${id}-font`} value={item.font} onChange={(e) => onChange({ font: e.target.value })} className={FIELD_CLASS}><FontOptions /></select>
              </div>
              <div className="flex gap-5">
                <Checkbox label="Bold" checked={item.isBold} onChange={(isBold) => onChange({ isBold })} />
                <Checkbox label="Italic" checked={item.isItalic} onChange={(isItalic) => onChange({ isItalic })} />
              </div>
              <Slider label="Size" unit=" pt" min={TEXT_SIZES.min} max={Math.max(96, Math.ceil(item.size))} value={Math.round(item.size)} onChange={(size) => onChange({ size })} />
              <ColorField label="Colour" value={item.color} onChange={(color) => onChange({ color })} />
              {item.text.includes("\n") && <Choice label="Lines" options={ALIGN} value={item.align} onChange={(align) => onChange({ align })} />}
            </>
          ) : (
            <Slider
              label="Width"
              unit="% of the page"
              min={3}
              max={Math.max(100, Math.round((item.w / pageWidth) * 100))}
              value={Math.round((item.w / pageWidth) * 100)}
              onChange={(percent) => onChange({ w: (percent / 100) * pageWidth })}
            />
          )}
          <div className="grid grid-cols-3 gap-2">
            <AddButton icon={RotateCw} label="Turn" onClick={() => onChange({ turn: (item.turn + 90) % 360 })} />
            <AddButton icon={Copy} label="Duplicate" onClick={onCopy} />
            <AddButton icon={Trash2} label="Remove" onClick={onRemove} />
          </div>
        </Group>
      )}
    </>
  )
}

function AddButton({ icon: Icon, label, ...props }) {
  return (
    <Button variant="outline" className="h-14 flex-col gap-1 rounded-sm border-foreground/30 bg-card px-1 text-xs" {...props}>
      <Icon aria-hidden="true" /> {label}
    </Button>
  )
}
