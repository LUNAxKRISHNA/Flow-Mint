import { Checkbox, Choice, Group, Slider } from "@/shared/editor/controls"
import { PAPERS } from "../lib/sheet"

const PER_SHEET = { 2: "2", 4: "4", 6: "6", 9: "9" }
const PAPER_NAMES = Object.fromEntries(Object.entries(PAPERS).map(([key, { label }]) => [key, label]))
const DIRECTIONS = { auto: "Best fit", upright: "Upright", sideways: "Sideways" }
const PRINTER_EDGE = 5 // mm that many printers leave empty

/** Settings of print sheets. */
export default function SheetPanel({ settings, onChange }) {
  const { perSheet, paper, direction, margin, gap } = settings
  return (
    <>
      <Group title="Sheet">
        <Choice label="Pages per sheet" options={PER_SHEET} value={String(perSheet)} onChange={(value) => onChange({ perSheet: Number(value) })} />
        <Choice label="Paper" options={PAPER_NAMES} value={paper} onChange={(value) => onChange({ paper: value })} />
        <Choice label="Direction" options={DIRECTIONS} value={direction} onChange={(value) => onChange({ direction: value })} />
      </Group>
      <Group title="Space">
        <Slider label="Margin" unit=" mm" min={0} max={30} value={margin} onChange={(value) => onChange({ margin: value })} />
        {margin < PRINTER_EDGE && <p role="status" className="text-xs leading-relaxed text-foreground/70">Many printers leave the outer {PRINTER_EDGE} mm empty, so the edges may be missing.</p>}
        <Slider label="Gap between pages" unit=" mm" min={0} max={30} value={gap} onChange={(value) => onChange({ gap: value })} />
        <Checkbox label="Cut lines" checked={settings.cutLines} onChange={(value) => onChange({ cutLines: value })} />
      </Group>
      <p className="p-4 text-xs leading-relaxed text-foreground/70">
        When you print, choose <strong>Actual size</strong> or <strong>100%</strong>. Otherwise the printer may shrink the sheet.
      </p>
    </>
  )
}
