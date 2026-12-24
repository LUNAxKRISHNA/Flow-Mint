import { useState } from "react"
import { Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox, Group } from "@/shared/editor/controls"
import { ExportError } from "@/shared/export/exportPages"

/** `onCopy` copies the text of the file in the preview, and resolves with a note. */
export default function MarkdownPanel({ settings, fileName, onChange, onCopy }) {
  const [copying, setCopying] = useState(false)
  const [note, setNote] = useState(null) // { text, fileName }

  const handleCopy = async () => {
    setCopying(true)
    setNote(null)
    let text
    try {
      text = await onCopy()
    } catch (err) {
      if (!(err instanceof ExportError)) console.error("Could not copy:", err)
      text = err instanceof ExportError ? err.message : "The text could not be copied. Try again."
    }
    setNote({ text, fileName })
    setCopying(false)
  }

  return (
    <Group title="Markdown">
      <p className="text-xs leading-relaxed text-foreground/70">
        Saves the text with its headings, lists, and simple tables, for notes and AI tools. Pictures are left out, and scans have no text to save.
      </p>
      <Checkbox label="Leave out page numbers and repeated headers" checked={settings.leaveOutRepeats} onChange={(leaveOutRepeats) => onChange({ leaveOutRepeats })} />
      <Checkbox label="Mark where each page starts" checked={settings.markPages} onChange={(markPages) => onChange({ markPages })} />
      <Button variant="outline" disabled={!fileName || copying} onClick={handleCopy} className="h-9 w-full rounded-sm bg-card text-xs">
        <Copy /> {copying ? "Copying…" : "Copy the text of this file"}
      </Button>
      <p role="status" className="text-xs leading-relaxed text-foreground/70">{note?.fileName === fileName && note?.text}</p>
      <p className="text-xs leading-relaxed text-foreground/70">
        A PDF does not say what is a heading or a table, so FlowPDF works it out from the layout. Check tables before you rely on them.
      </p>
    </Group>
  )
}
