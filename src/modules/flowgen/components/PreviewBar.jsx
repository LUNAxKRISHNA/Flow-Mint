import { ChevronLeft, ChevronRight, Eye, EyeOff } from "lucide-react"
import { Button } from "@/components/ui/button"

/** Switches the canvas between field names and the values of one CSV row. */
export default function PreviewBar({ rowIndex, rowCount, onChange }) {
  const isOn = rowIndex !== null

  return (
    <div className="h-11 shrink-0 border-t border-border/20 bg-card flex items-center justify-center gap-2 px-4 text-xs">
      <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => onChange(isOn ? null : 0)}>
        {isOn ? <EyeOff /> : <Eye />}
        {isOn ? "Show field names" : "Preview data"}
      </Button>
      {isOn && (
        <>
          <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Previous row" disabled={rowIndex === 0} onClick={() => onChange(rowIndex - 1)}>
            <ChevronLeft />
          </Button>
          <span role="status" className="min-w-[88px] text-center tabular-nums">Row {rowIndex + 1} of {rowCount}</span>
          <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Next row" disabled={rowIndex >= rowCount - 1} onClick={() => onChange(rowIndex + 1)}>
            <ChevronRight />
          </Button>
        </>
      )}
    </div>
  )
}
