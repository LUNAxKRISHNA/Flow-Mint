import { useId } from "react"
import { Label } from "@/components/ui/label"
import { FIELD_CLASS } from "@/shared/editor/controls"

export default function ColumnSelect({ label, headers, value, onChange }) {
  const id = useId()
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs">{label}</Label>
      <select id={id} value={value ?? ""} onChange={(e) => onChange(e.target.value || null)} className={FIELD_CLASS}>
        <option value="">Choose a column</option>
        {headers.map((header) => <option key={header} value={header}>{header}</option>)}
      </select>
    </div>
  )
}
