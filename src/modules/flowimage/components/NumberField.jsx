import { useId, useState } from "react"
import { Label } from "@/components/ui/label"
import { FIELD_CLASS } from "@/shared/editor/controls"

/** A whole number. While typing, only numbers within the limits are passed on. Empty is null, if allowed. */
export default function NumberField({ label, unit, value, min = 1, max, canBeEmpty = false, placeholder, onChange }) {
  const id = useId()
  const [draft, setDraft] = useState(null) // text while it is being edited

  const handleText = (text) => {
    const digits = text.replace(/\D/g, "")
    setDraft(digits)
    const number = Number(digits)
    if (!digits && canBeEmpty) onChange(null)
    else if (digits && number >= min && number <= max) onChange(number)
  }
  const finish = () => {
    if (draft) {
      const number = Math.min(max, Math.max(min, Number(draft)))
      if (number !== value) onChange(number)
    }
    setDraft(null)
  }

  return (
    <div className="min-w-0 flex-1 space-y-1.5">
      <Label htmlFor={id} className="text-xs">{label}{unit && <span className="font-normal text-foreground/70"> ({unit})</span>}</Label>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        value={draft ?? value ?? ""}
        placeholder={placeholder}
        onChange={(e) => handleText(e.target.value)}
        onBlur={finish}
        onKeyDown={(e) => { if (e.key === "Enter") finish() }}
        className={`${FIELD_CLASS} tabular-nums`}
      />
    </div>
  )
}
