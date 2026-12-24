import { useId, useState } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export const FIELD_CLASS = "h-9 w-full min-w-0 rounded-sm border border-foreground/30 bg-card px-2 text-sm text-foreground"

export function Group({ title, children }) {
  return (
    <section className="space-y-4 border-b border-foreground/15 p-4 last:border-b-0">
      <h2 className="text-sm font-bold">{title}</h2>
      {children}
    </section>
  )
}

/** A few choices next to each other. */
export function Choice({ label, options, value, onChange }) {
  return (
    <div className="space-y-1.5">
      <span className="text-xs font-medium">{label}</span>
      <div role="group" aria-label={label} className="flex h-9 divide-x divide-foreground/30 border border-foreground/30 bg-card rounded-sm">
        {Object.entries(options).map(([key, text]) => (
          <button
            key={key}
            type="button"
            aria-pressed={value === key}
            onClick={() => onChange(key)}
            className="flex-1 px-1 text-xs hover:bg-foreground/5 aria-pressed:bg-primary/25 aria-pressed:font-bold"
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Slider({ label, unit = "", value, min, max, step = 1, onChange }) {
  const id = useId()
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <Label htmlFor={id} className="text-xs">{label}</Label>
        <span className="tabular-nums text-foreground/70">{value}{unit}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="block h-6 w-full accent-foreground"
      />
    </div>
  )
}

/** A colour, picked or typed. Only complete colours are passed on. */
export function ColorField({ label, value, onChange }) {
  const id = useId()
  const [draft, setDraft] = useState(null) // text while it is not a colour yet

  const handleText = (text) => {
    const hex = `#${text.replace(/^#/, "")}`
    if (/^#[0-9a-f]{6}$/i.test(hex)) {
      setDraft(null)
      onChange(hex.toLowerCase())
    } else {
      setDraft(text)
    }
  }

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs">{label}</Label>
      <div className="flex gap-2">
        <input
          type="color"
          aria-label={`Pick: ${label}`}
          value={value}
          onChange={(e) => { setDraft(null); onChange(e.target.value) }}
          className="h-9 w-10 shrink-0 cursor-pointer rounded-sm border border-foreground/30 bg-card p-0.5"
        />
        <Input
          id={id}
          value={draft ?? value}
          maxLength={7}
          spellCheck={false}
          aria-invalid={draft !== null}
          onChange={(e) => handleText(e.target.value)}
          onBlur={() => setDraft(null)}
          className="h-9 rounded-sm border-foreground/30 bg-card font-mono text-sm uppercase"
        />
      </div>
    </div>
  )
}

export function Checkbox({ label, checked, onChange }) {
  return (
    <label className="flex min-h-6 cursor-pointer items-center gap-2 text-xs">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-foreground" />
      {label}
    </label>
  )
}
