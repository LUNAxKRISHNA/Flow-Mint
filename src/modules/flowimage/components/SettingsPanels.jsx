import { useId, useRef } from "react"
import { Label } from "@/components/ui/label"
import { Checkbox, Choice, ColorField, FIELD_CLASS, Group, Slider } from "@/shared/editor/controls"
import { TOKENS } from "../lib/names"
import { PRESETS, SHAPES } from "../lib/plan"
import { TYPES } from "../lib/types"
import NumberField from "./NumberField"

const NOTE = "text-xs leading-relaxed text-foreground/70"
const MOST_SIDE = 16_000

const RESIZE = { none: "Off", fit: "Fit", fill: "Fill", percent: "Percent" }
const RESIZE_NOTES = {
  none: "Images keep their size.",
  fit: "The whole image fits inside this size. Leave one empty to use only the other.",
  fill: "Every image gets exactly this size. What does not fit is cut off.",
  percent: "Every image is made smaller or larger by the same amount.",
}

/** `smallCount` is how many images are too small to fill the size. */
export function ResizePanel({ settings, smallCount, onChange }) {
  const id = useId()
  const { resize, width, height, percent, enlarge } = settings
  const hasSize = resize === "fit" || resize === "fill"
  const preset = Object.keys(PRESETS).find((key) => ["resize", "width", "height"].every((name) => PRESETS[key][name] === settings[name])) ?? ""
  return (
    <Group title="Resize">
      <Choice label="How" options={RESIZE} value={resize} onChange={(value) => onChange({ resize: value })} />
      <p className={NOTE}>{RESIZE_NOTES[resize]}</p>
      {hasSize && (
        <>
          <div className="space-y-1.5">
            <Label htmlFor={id} className="text-xs">Common sizes</Label>
            <select
              id={id}
              value={preset}
              onChange={(e) => {
                const { resize: how, width: w, height: h } = PRESETS[e.target.value]
                onChange({ resize: how, width: w, height: h })
              }}
              className={FIELD_CLASS}
            >
              <option value="" disabled>Own size</option>
              {Object.entries(PRESETS).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </div>
          <div className="flex gap-3">
            <NumberField label="Width" unit="px" value={width} max={MOST_SIDE} canBeEmpty placeholder="Any" onChange={(value) => onChange({ width: value })} />
            <NumberField label="Height" unit="px" value={height} max={MOST_SIDE} canBeEmpty placeholder="Any" onChange={(value) => onChange({ height: value })} />
          </div>
          {resize === "fill" && !(width && height) && <p className={NOTE}>Set both to get an exact size.</p>}
          <Checkbox label="Enlarge images that are smaller" checked={enlarge} onChange={(value) => onChange({ enlarge: value })} />
          {smallCount > 0 && (
            <p role="status" className={NOTE}>
              {smallCount === 1 ? "1 image is smaller than this. It gets" : `${smallCount} images are smaller than this. They get`} the right shape, but not the full size.
            </p>
          )}
        </>
      )}
      {resize === "percent" && <Slider label="Size" unit="%" min={5} max={200} step={5} value={percent} onChange={(value) => onChange({ percent: value })} />}
    </Group>
  )
}

export function CropPanel({ settings, canMove, onChange }) {
  const { shape, resize, width, height } = settings
  const isDecided = resize === "fill" && Boolean(width && height)
  return (
    <Group title="Crop and turn">
      {isDecided ? (
        <p className={NOTE}>The size under <strong>Resize</strong> decides the shape.</p>
      ) : (
        <div className="space-y-1.5">
          <span className="text-xs font-medium">Shape</span>
          <div role="group" aria-label="Shape" className="grid grid-cols-3 gap-2">
            {Object.entries(SHAPES).map(([key, { label, ratio = 0 }]) => (
              <button
                key={key}
                type="button"
                aria-pressed={shape === key}
                onClick={() => onChange({ shape: key })}
                className="flex h-9 items-center justify-center gap-2 rounded-sm border border-foreground/30 bg-card text-xs hover:border-foreground aria-pressed:border-foreground aria-pressed:bg-primary/25 aria-pressed:font-bold"
              >
                {ratio > 0 && <span aria-hidden="true" className="border border-current" style={{ width: 14 * Math.min(1, ratio), height: 14 / Math.max(1, ratio) }} />}
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
      {canMove && <p className={NOTE}>To choose what stays, click <strong>Before</strong> and drag the frame, or use the arrow keys. Every image has its own frame.</p>}
      <p className={NOTE}>To turn an image, select it in the list.</p>
    </Group>
  )
}

const FORMATS = { keep: "Keep", ...Object.fromEntries(Object.entries(TYPES).map(([key, { label }]) => [key, label])) }
const FORMAT_NOTES = {
  keep: "Images stay JPG, PNG, or WebP. Other kinds become JPG or PNG.",
  jpg: "Small files that open everywhere. Best for photos.",
  png: "Every detail stays, also see-through areas. Best for logos and screenshots. Photos get large.",
  webp: "Smaller than JPG, also with see-through areas. Best for websites.",
}

/** `hasAlpha` is whether an image that becomes a JPG has see-through areas. */
export function FormatPanel({ settings, canWebp, hasAlpha, onChange }) {
  const { format, background } = settings
  const formats = canWebp ? FORMATS : Object.fromEntries(Object.entries(FORMATS).filter(([key]) => key !== "webp"))
  return (
    <Group title="Convert">
      <Choice label="Format" options={formats} value={format} onChange={(value) => onChange({ format: value })} />
      <p className={NOTE}>{FORMAT_NOTES[format]}</p>
      {!canWebp && <p className={NOTE}>This browser cannot make WebP files, so they become JPG or PNG.</p>}
      {hasAlpha && (
        <>
          <ColorField label="Background for see-through areas" value={background} onChange={(value) => onChange({ background: value })} />
          <p className={NOTE}>A JPG cannot be see-through.</p>
        </>
      )}
    </Group>
  )
}

const LIMITS = { quality: "By quality", size: "By file size" }

/** `hasPng` is whether an image is saved as PNG. */
export function CompressPanel({ settings, hasPng, onChange }) {
  const { limit, quality, maxKb, mayShrink } = settings
  return (
    <Group title="Compress">
      <Choice label="How" options={LIMITS} value={limit} onChange={(value) => onChange({ limit: value })} />
      {limit === "quality" ? (
        <>
          <Slider label="Quality" unit="%" min={10} max={100} step={5} value={quality} onChange={(value) => onChange({ quality: value })} />
          <p className={NOTE}>80% looks the same to most people. Lower makes smaller files.</p>
        </>
      ) : (
        <>
          <NumberField label="Largest file size" unit="KB" value={maxKb} min={5} max={25_000} onChange={(value) => onChange({ maxKb: value })} />
          <Checkbox label="Also make width and height smaller if needed" checked={mayShrink} onChange={(value) => onChange({ mayShrink: value })} />
          <p className={NOTE}>Each image gets the best quality that stays below this size.</p>
        </>
      )}
      {hasPng && <p className={NOTE}>PNG keeps every detail, so {limit === "quality" ? "the quality does not change it" : "only a smaller width and height can reach a file size"}. Convert to WebP or JPG for much smaller files.</p>}
    </Group>
  )
}

/** `example` is the new name of the selected image. */
export function RenamePanel({ settings, example, onChange }) {
  const id = useId()
  const inputRef = useRef(null)
  const { pattern, numberStart } = settings

  const insert = (token) => {
    const { selectionStart, selectionEnd } = inputRef.current
    onChange({ pattern: pattern.slice(0, selectionStart) + token + pattern.slice(selectionEnd) })
    inputRef.current.focus()
  }

  return (
    <Group title="Rename">
      <div className="space-y-1.5">
        <Label htmlFor={id} className="text-xs">New name</Label>
        <input ref={inputRef} id={id} value={pattern} maxLength={100} autoComplete="off" spellCheck={false} placeholder="{name}" onChange={(e) => onChange({ pattern: e.target.value })} className={FIELD_CLASS} />
      </div>
      <div className="space-y-1.5">
        <span className="text-xs font-medium">Add</span>
        <div role="group" aria-label="Add to the name" className="flex flex-wrap gap-2">
          {Object.entries(TOKENS).map(([token, label]) => (
            <button key={token} type="button" onClick={() => insert(token)} className="h-8 rounded-sm border border-foreground/30 bg-card px-2.5 text-xs hover:border-foreground">{label}</button>
          ))}
        </div>
      </div>
      {/\{number\}/i.test(pattern) && <NumberField label="First number" value={numberStart} min={0} max={999_999} onChange={(value) => onChange({ numberStart: value })} />}
      {example && <p role="status" className={`${NOTE} break-all`}>This image: <strong>{example}</strong></p>}
    </Group>
  )
}
