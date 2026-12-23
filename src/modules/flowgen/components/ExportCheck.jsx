import { TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"

/** Asks before an export in which every file would show a field name, or look the same. */
export default function ExportCheck({ isOpen, rowCount, hasFields, unmappedFields, onClose, onAddField, onChooseColumns, onExport }) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="font-['Space_Grotesk']">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-center sm:justify-start gap-2">
            <TriangleAlert className="h-5 w-5 shrink-0 text-amber-600" />
            {hasFields ? "Some fields have no column" : "There are no fields yet"}
          </DialogTitle>
          <DialogDescription className="leading-relaxed text-foreground/70">
            {hasFields
              ? "These names will be printed as they are, instead of a value from your CSV:"
              : `Without fields, nothing from your CSV is added, so all ${rowCount} pages will look the same.`}
          </DialogDescription>
        </DialogHeader>
        {hasFields && (
          <ul className="max-h-40 overflow-y-auto space-y-1 font-mono text-sm">
            {unmappedFields.map((field) => <li key={field.id} className="break-words">{`{{${field.key}}}`}</li>)}
          </ul>
        )}
        <DialogFooter className="gap-2 sm:space-x-0">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="outline" onClick={onExport}>Export anyway</Button>
          {hasFields
            ? <Button onClick={onChooseColumns}>Choose columns</Button>
            : <Button onClick={onAddField}>Add a field</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
