import { AlertCircle, ArrowLeft, Save } from "lucide-react"
import { Button } from "@/components/ui/button"

const STATUS_TEXT = { saving: "Saving…", saved: "Saved", error: "Not saved" }

/**
 * Top of an editor: back, name, saving, and the actions of the tool as children.
 * @param {Object} props
 * @param {React.ReactNode} props.name
 * @param {Object} props.saving - From `useProjectSaving`.
 * @param {React.ReactNode} [props.badge]
 */
export default function WorkspaceHeader({ backLabel, onBack, name, badge, saving, children }) {
  const { status, error, canSave, saveNow } = saving
  return (
    <>
      <header className="h-14 shrink-0 border-b border-border flex items-center justify-between gap-2 px-2 sm:px-4 bg-card/50 z-50 relative">
        <div className="flex items-center gap-2 min-w-0">
          <Button variant="ghost" size="icon" className="shrink-0" aria-label={backLabel} onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="h-4 w-px bg-border sm:mx-1 shrink-0" />
          <div className="min-w-0 max-w-[160px] md:max-w-[240px]">
            {name}
            <p role="status" className={`text-[11px] leading-tight ${status === "error" ? "text-red-600" : "text-foreground/65"}`}>
              {STATUS_TEXT[status]}
            </p>
          </div>
          {badge && (
            <span className="hidden sm:inline text-xs font-mono text-foreground/80 bg-primary/10 px-2 py-0.5 rounded-sm border border-primary-ink/30 shrink-0">
              {badge}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <Button variant="outline" size="sm" className="hidden sm:flex" disabled={!canSave} onClick={saveNow}>
            <Save className="h-4 w-4" /> Save
          </Button>
          <Button variant="ghost" size="icon" className="sm:hidden" aria-label="Save" disabled={!canSave} onClick={saveNow}>
            <Save className="h-4 w-4" />
          </Button>
          {children}
        </div>
      </header>

      {error && (
        <div role="alert" className="px-4 py-2 bg-red-500/10 border-b border-red-500/20 flex items-center gap-3 text-red-700 text-xs">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="flex-1">Your changes are not being saved. {error.message}</span>
          {error.canRetry && (
            <Button variant="outline" size="sm" className="h-7 text-xs" onClick={saveNow}>Try again</Button>
          )}
        </div>
      )}
    </>
  )
}
