import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { ArrowLeft, Play } from "lucide-react"
import { Button } from "@/components/ui/button"

/**
 * The work page: a header, the preview in the middle, a list on the left, and settings on the right.
 * On small screens, the list and the settings take turns.
 */
export default function StudioLayout({ title, listName, list, preview, settings, buttons, exportLabel, canExport, onExport }) {
  const navigate = useNavigate()
  const [panel, setPanel] = useState("list")
  const panelClass = (id) => `${panel === id ? "block" : "hidden"} lg:block min-h-0 overflow-y-auto bg-background md:border-l border-foreground/20`

  return (
    <div className="h-dvh w-full flex flex-col bg-background pt-16">
      <header className="relative z-40 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border bg-card/50 px-2 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <Button variant="ghost" size="icon" className="shrink-0" aria-label="Back to all tools" onClick={() => navigate("/tools")}><ArrowLeft /></Button>
          <div className="h-4 w-px shrink-0 bg-border sm:mx-1" />
          <div className="min-w-0">
            <h1 className="truncate text-sm font-medium leading-tight">{title}</h1>
            <p className="truncate text-[11px] leading-tight text-foreground/65">Not saved<span className="hidden sm:inline">. Export before you close the tab</span></p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {buttons}
          <Button disabled={!canExport} onClick={onExport} className="h-9 rounded-sm px-3 font-bold sm:px-4">
            <Play /> Export<span className="hidden sm:inline">{exportLabel && ` ${exportLabel}`}</span>
          </Button>
        </div>
      </header>

      <main className="grid min-h-0 flex-1 grid-rows-[38dvh_auto_minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_320px] md:grid-rows-[auto_minmax(0,1fr)] lg:grid-cols-[320px_minmax(0,1fr)_320px] lg:grid-rows-1">
        <section aria-label="Preview" className="min-h-0 min-w-0 bg-muted system-grid md:row-span-2 lg:order-2 lg:row-span-1">{preview}</section>
        <div role="group" aria-label="Panel to show" className="flex border-y border-foreground/20 bg-card md:border-l md:border-t-0 lg:hidden">
          {[["list", listName], ["settings", "Settings"]].map(([id, label]) => (
            <button key={id} type="button" aria-pressed={panel === id} onClick={() => setPanel(id)} className="h-11 flex-1 border-b-2 border-transparent text-sm aria-pressed:border-foreground aria-pressed:font-bold">{label}</button>
          ))}
        </div>
        <aside aria-label={listName} className={`${panelClass("list")} lg:order-1 lg:border-l-0 lg:border-r`}>{list}</aside>
        <aside aria-label="Settings" className={`${panelClass("settings")} lg:order-3`}>{settings}</aside>
      </main>
    </div>
  )
}
