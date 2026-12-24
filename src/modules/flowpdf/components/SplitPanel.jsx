import { useId } from "react"
import { Label } from "@/components/ui/label"
import { Choice, FIELD_CLASS, Group, Slider } from "@/shared/editor/controls"

const WAYS = { page: "Each page", ranges: "Ranges", every: "Every few" }

/** How to split. `result` is from `splitPages`. */
export default function SplitPanel({ split, result, onChange }) {
  const id = useId()
  const { parts, error, unused } = result
  return (
    <Group title="Split">
      <Choice label="Make a file for" options={WAYS} value={split.splitBy} onChange={(splitBy) => onChange({ splitBy })} />
      {split.splitBy === "ranges" && (
        <div className="space-y-1.5">
          <Label htmlFor={id} className="text-xs">Pages of each file</Label>
          <input
            id={id}
            value={split.ranges}
            placeholder="1-3, 4-6"
            autoComplete="off"
            aria-describedby={`${id}-hint`}
            aria-invalid={Boolean(error && split.ranges)}
            onChange={(e) => onChange({ ranges: e.target.value })}
            className={FIELD_CLASS}
          />
          <p id={`${id}-hint`} className="text-xs leading-relaxed text-foreground/70">
            A comma starts a new file. The numbers are the ones in your page list, and <strong>7-</strong> means from 7 to the end.
          </p>
        </div>
      )}
      {split.splitBy === "every" && <Slider label="Pages in each file" min={2} max={50} value={split.every} onChange={(every) => onChange({ every })} />}
      <p role="status" className={`text-xs leading-relaxed ${error ? "text-red-700" : "text-foreground/80"}`}>
        {error ? split.ranges.trim() && error : (parts.length > 0 && `Makes ${parts.length === 1 ? "1 PDF" : `${parts.length} PDFs, in a ZIP`}.`)}
        {unused > 0 && ` ${unused === 1 ? "1 page is" : `${unused} pages are`} left out.`}
      </p>
    </Group>
  )
}
