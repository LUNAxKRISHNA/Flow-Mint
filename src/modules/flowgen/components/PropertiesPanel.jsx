import { Type, AlignLeft, AlignCenter, AlignRight, Copy, Trash2, Italic, X } from "lucide-react"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { FONT_LIST } from "../lib/fonts"

export default function PropertiesPanel({ placeholder, onPropertyChange, onDuplicate, onDelete, isOpen = false, onClose }) {
  // Shared sheet class: fixed bottom sheet on mobile, static sidebar on desktop
  const sheetClass = [
    // Mobile: fixed bottom sheet
    "fixed bottom-0 left-0 right-0 z-50 flex flex-col",
    "bg-card border-t border-border rounded-t-2xl",
    "max-h-[80dvh]",
    "transition-[transform,visibility] duration-300 ease-out",
    isOpen ? "translate-y-0" : "translate-y-full invisible",
    // Desktop: override to static sidebar
    "md:relative md:bottom-auto md:left-auto md:right-auto",
    "md:w-72 md:max-h-none md:rounded-none md:border-t-0 md:border-l",
    "md:visible md:translate-y-0 md:z-10 md:shadow-sm",
  ].join(" ")

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 md:hidden"
          onClick={onClose}
        />
      )}

      <aside className={sheetClass}>
        {/* Drag handle — mobile only */}
        <div className="flex justify-center pt-3 pb-1 md:hidden flex-shrink-0">
          <div className="w-10 h-1 rounded-full bg-border/50" />
        </div>

        {!placeholder ? (
          /* ── Empty state ──────────────────────────────────── */
          <div className="flex flex-col items-center justify-center text-center p-6 flex-1">
            <div className="w-12 h-12 border border-dashed border-border/40 flex items-center justify-center mb-4">
              <Type className="h-5 w-5 text-muted-foreground" />
            </div>
            <h3 className="font-medium text-sm text-foreground">No field selected</h3>
            <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
              Click a field on the template, or use the{" "}
              <span className="font-semibold text-foreground/70">Add text field</span> button to create one.
            </p>
          </div>
        ) : (
          /* ── Populated state ──────────────────────────────── */
          <>
            {/* Header */}
            <div className="h-12 border-b border-border flex items-center justify-between px-4 flex-shrink-0">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" style={{ boxShadow: "0 0 4px hsl(var(--primary) / 0.8)" }} />
                <h2 className="font-semibold text-sm">Field Inspector</h2>
              </div>
              <button
                onClick={onClose}
                className="md:hidden text-muted-foreground hover:text-foreground transition-colors h-10 w-10 -mr-3 flex items-center justify-center"
                aria-label="Close inspector"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Live token preview */}
            <div className="px-4 py-3 border-b border-border/30 flex-shrink-0"
              style={{ background: "hsl(var(--primary) / 0.04)" }}>
              <p className="font-mono text-[10px] tracking-widest text-foreground/65 uppercase mb-1">Shown on the template as</p>
              <p className="font-mono text-sm font-semibold" >
                {`{{${placeholder.key}}}`}
              </p>
              <p className="font-mono text-[10px] text-foreground/65 mt-1">
                x: {Math.round(placeholder.x)}px · y: {Math.round(placeholder.y)}px
              </p>
            </div>

            <ScrollArea className="flex-1 p-4">
              <div className="space-y-6">

                {/* Field Name */}
                <div className="space-y-2">
                  <Label className="text-xs font-mono tracking-widest text-foreground/65 uppercase" htmlFor="field-name">Field Name</Label>
                  <Input
                    id="field-name"
                    value={placeholder.key}
                    onChange={(e) => onPropertyChange(placeholder.id, "key", e.target.value)}
                    className="h-8 text-sm font-mono"
                    placeholder="e.g. Name, Date, Score"
                  />
                  <p className="text-xs text-foreground/65">
                    Use the name of a CSV column, and it is matched for you
                  </p>
                </div>

                {/* Typography */}
                <div className="space-y-3 pt-4 border-t border-border/30">
                  <h3 className="text-xs font-mono tracking-widest text-foreground/65 uppercase">Typography</h3>

                  <div className="space-y-1">
                    <Label className="text-xs" htmlFor="font-family">Font Family</Label>
                    <select
                      id="font-family"
                      value={placeholder.fontFamily}
                      onChange={(e) => onPropertyChange(placeholder.id, "fontFamily", e.target.value)}
                      className="flex h-8 w-full border border-input bg-background px-3 py-1 text-sm shadow-sm font-mono"
                    >
                      {Array.from(new Set(FONT_LIST.map(f => f.category))).map(cat => (
                        <optgroup key={cat} label={cat.toUpperCase()} className="text-[10px] tracking-widest bg-muted/50">
                          {FONT_LIST.filter(f => f.category === cat).map(font => (
                            <option key={font.name} value={font.name} style={{ fontFamily: font.name }}>
                              {font.name}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs" htmlFor="font-size">Font Size</Label>
                      <div className="relative">
                        <Input
                          id="font-size"
                          type="number"
                          value={placeholder.fontSize}
                          onChange={(e) => onPropertyChange(placeholder.id, "fontSize", Number(e.target.value))}
                          className="h-8 text-sm pr-6"
                          min={8}
                          max={120}
                        />
                        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">px</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-[1fr_auto] gap-2 items-end">
                      <div className="space-y-1">
                        <Label className="text-xs" htmlFor="font-weight">Weight</Label>
                        <select
                          id="font-weight"
                          value={placeholder.fontWeight}
                          onChange={(e) => onPropertyChange(placeholder.id, "fontWeight", e.target.value)}
                          className="flex h-8 w-full border border-input bg-background px-3 py-1 text-sm shadow-sm"
                        >
                          <option>Normal</option>
                          <option>Medium</option>
                          <option>Bold</option>
                        </select>
                      </div>
                      <button
                        onClick={() => onPropertyChange(placeholder.id, "fontStyle", placeholder.fontStyle === "italic" ? "normal" : "italic")}
                        className={`h-8 w-8 flex items-center justify-center border border-input rounded-sm transition-colors
                          ${placeholder.fontStyle === "italic"
                            ? "bg-primary/20 text-foreground border-primary-ink/50"
                            : "text-muted-foreground hover:bg-muted/50"
                          }`}
                        aria-label="Italic"
                        aria-pressed={placeholder.fontStyle === "italic"}
                      >
                        <Italic className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Alignment */}
                  <div className="space-y-1 pt-1">
                    <span className="text-xs font-medium leading-none">Alignment</span>
                    <div role="group" aria-label="Alignment" className="flex border border-input overflow-hidden h-8">
                      {[
                        { value: "left", icon: <AlignLeft className="h-3.5 w-3.5" /> },
                        { value: "center", icon: <AlignCenter className="h-3.5 w-3.5" /> },
                        { value: "right", icon: <AlignRight className="h-3.5 w-3.5" /> },
                      ].map(({ value, icon }) => (
                        <button
                          key={value}
                          onClick={() => onPropertyChange(placeholder.id, "align", value)}
                          aria-label={`Align ${value}`}
                          aria-pressed={placeholder.align === value}
                          className={`flex-1 h-full flex items-center justify-center border-r last:border-r-0 border-input transition-colors
                            ${placeholder.align === value
                              ? "bg-primary/20 text-foreground"
                              : "text-muted-foreground hover:bg-muted/50"
                            }`}
                        >
                          {icon}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Shrink to fit */}
                  <label className="flex items-start gap-2 pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={placeholder.shrinkToFit ?? false}
                      onChange={(e) => onPropertyChange(placeholder.id, "shrinkToFit", e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-primary"
                    />
                    <span className="text-xs">
                      Shrink text to fit
                      <span className="block text-muted-foreground">Makes long values smaller instead of cutting them off</span>
                    </span>
                  </label>

                  {/* Color */}
                  <div className="space-y-1 pt-1">
                    <Label className="text-xs" htmlFor="text-color">Text Color</Label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        aria-label="Pick a text colour"
                        value={placeholder.color}
                        onChange={(e) => onPropertyChange(placeholder.id, "color", e.target.value)}
                        className="h-8 w-8 rounded-sm border border-input cursor-pointer bg-transparent p-0.5"
                      />
                      <Input
                        id="text-color"
                        value={placeholder.color}
                        onChange={(e) => onPropertyChange(placeholder.id, "color", e.target.value)}
                        className="h-8 text-sm uppercase font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Position (read-only display) */}
                <div className="space-y-2 pt-4 border-t border-border/30">
                  <h3 className="text-xs font-mono tracking-widest text-foreground/65 uppercase">Position</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {[["X", "x"], ["Y", "y"], ["W", "width"], ["H", "height"]].map(([label, key]) => (
                      <div key={key} className="space-y-1">
                        <span className="text-xs font-medium leading-none">{label}</span>
                        <div className="h-8 border border-input bg-muted/30 px-3 flex items-center">
                          <span className="text-sm font-mono text-foreground/65">{Math.round(placeholder[key])}</span>
                          <span className="text-xs text-muted-foreground ml-auto">px</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            </ScrollArea>

            {/* Actions footer */}
            <div className="p-4 border-t border-border/30 flex-shrink-0 flex gap-2">
              <Button variant="outline" size="sm" className="flex-1" onClick={() => onDuplicate(placeholder.id)}>
                <Copy /> Duplicate
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1 text-red-700 border-red-300 hover:bg-red-50 hover:text-red-800 transition-colors"
                onClick={() => onDelete(placeholder.id)}
              >
                <Trash2 /> Remove
              </Button>
            </div>
          </>
        )}
      </aside>
    </>
  )
}
