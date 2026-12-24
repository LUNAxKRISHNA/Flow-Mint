import { Choice, Group } from "@/shared/editor/controls"
import { COMPRESS_LEVELS } from "../lib/compress"

const LEVELS = Object.fromEntries(Object.entries(COMPRESS_LEVELS).map(([key, { label }]) => [key, label]))

export default function CompressPanel({ level, onChange }) {
  return (
    <Group title="Compress">
      <Choice label="Photo quality" options={LEVELS} value={level} onChange={(compressLevel) => onChange({ compressLevel })} />
      <p className="text-xs leading-relaxed text-foreground/70">{COMPRESS_LEVELS[level].detail} The preview shows the photos as they are now.</p>
      <p className="text-xs leading-relaxed text-foreground/70">
        Only photos and scans get smaller. Text stays sharp, so a PDF with only text hardly changes. You see the new size after the export.
      </p>
    </Group>
  )
}
