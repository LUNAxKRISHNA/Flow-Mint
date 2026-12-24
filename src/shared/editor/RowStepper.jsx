import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"

/** Goes through the rows of a CSV. `rowIndex` starts at 0. */
export default function RowStepper({ rowIndex, rowCount, onChange }) {
  return (
    <>
      <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Previous row" disabled={rowIndex === 0} onClick={() => onChange(rowIndex - 1)}>
        <ChevronLeft />
      </Button>
      <span role="status" className="min-w-[88px] text-center text-xs tabular-nums">Row {rowIndex + 1} of {rowCount}</span>
      <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Next row" disabled={rowIndex >= rowCount - 1} onClick={() => onChange(rowIndex + 1)}>
        <ChevronRight />
      </Button>
    </>
  )
}
