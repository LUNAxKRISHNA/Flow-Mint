import { TriangleAlert } from "lucide-react"

/** A problem that does not stop the user. */
export default function WarningNote({ children }) {
  return (
    <div role="status" className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-sm flex gap-3 text-sm text-foreground/80">
      <TriangleAlert className="h-4 w-4 mt-0.5 shrink-0 text-amber-600" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
