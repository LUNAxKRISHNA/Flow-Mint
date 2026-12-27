import { useId, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Group } from "@/shared/editor/controls"
import ErrorNote from "@/shared/page/ErrorNote"
import TextEditor from "./TextEditor"

/** Subject and message, with values from the list. */
export default function MessagePanel({ headers, settings, unknown, onSettings }) {
  const id = useId()
  const [editor, setEditor] = useState(null)
  // Takes on the formatting around it
  const insertField = (header) => editor.chain().focus().command(({ tr }) => { tr.insertText(`{{${header}}}`); return true }).run()

  return (
    <Group title="2. Your message">
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-subject`} className="text-xs">Subject</Label>
        <Input id={`${id}-subject`} value={settings.subject} onChange={(e) => onSettings({ subject: e.target.value })} className="h-9 rounded-sm border-foreground/30 bg-card" />
      </div>
      <div className="space-y-1.5">
        <span className="text-xs font-medium">Message</span>
        <TextEditor label="Message" value={settings.body} onChange={(body) => onSettings({ body })} onReady={setEditor} />
      </div>
      {headers.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-foreground/70">Add a value from your list to the message. You can type these in the subject too.</p>
          <div className="flex flex-wrap gap-2">
            {headers.map((header) => (
              <Button key={header} variant="outline" size="sm" className="max-w-full font-mono text-xs" onClick={() => insertField(header)}>
                <span className="truncate">{`{{${header}}}`}</span>
              </Button>
            ))}
          </div>
        </div>
      )}
      {unknown.length > 0 && (
        <ErrorNote>
          <p className="min-w-0 break-words">Your list has no column called {unknown.map((name) => `"${name}"`).join(", ")}. Correct the name, or remove it.</p>
        </ErrorNote>
      )}
    </Group>
  )
}
