import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"

/** Goes through the rows of a CSV, or other things named by `noun`. `rowIndex` starts at 0. */
export default function RowStepper({ rowIndex, rowCount, noun = "row", onChange }) {
  return (
    <>
      <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Previous ${noun}`} disabled={rowIndex === 0} onClick={() => onChange(rowIndex - 1)}>
        <ChevronLeft />
      </Button>
      <span role="status" className="min-w-[88px] text-center text-xs tabular-nums"><span className="capitalize">{noun}</span> {rowIndex + 1} of {rowCount}</span>
      <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Next ${noun}`} disabled={rowIndex >= rowCount - 1} onClick={() => onChange(rowIndex + 1)}>
        <ChevronRight />
      </Button>
    </>
  )
}
