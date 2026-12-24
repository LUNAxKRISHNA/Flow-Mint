import { useState } from "react"
import { ChevronDown, Play } from "lucide-react"

/**
 * Button that starts an export, with the menu for the file format next to it.
 * @param {Object} props
 * @param {Object} props.formats - { key: { short, label, detail } }
 * @param {string} props.format  - Key of the chosen one
 */
export default function ExportButton({ formats, format, onFormat, onExport, children }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div
      className="flex items-stretch h-9 border border-primary-ink/40 rounded-sm"
      onKeyDown={(e) => { if (e.key === "Escape") setIsOpen(false) }}
    >
      <div className="relative">
        <button
          onClick={() => setIsOpen((open) => !open)}
          aria-label={`File format: ${formats[format].label}`}
          aria-expanded={isOpen}
          className="flex items-center gap-1 px-3 h-full font-mono text-[10px] tracking-widest uppercase text-foreground hover:bg-primary/10 transition-colors"
        >
          {formats[format].short}
          <ChevronDown className="h-3 w-3" />
        </button>
        {isOpen && (
          <>
            {/* Click-away backdrop */}
            <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
            <div
              className="absolute top-full right-0 mt-1 z-50 min-w-[200px] font-mono text-[10px] tracking-widest uppercase"
              style={{ background: "rgba(10,10,10,0.97)", border: "1px solid hsl(var(--primary) / 0.25)", boxShadow: "0 8px 32px rgba(0,0,0,0.6)" }}
            >
              {Object.entries(formats).map(([key, { label, detail }]) => (
                <button
                  key={key}
                  onClick={() => { onFormat(key); setIsOpen(false) }}
                  className={`w-full px-4 py-2.5 text-left hover:bg-primary/10 transition-colors flex items-center gap-2 ${format === key ? "text-primary" : "text-white/70"}`}
                  aria-pressed={format === key}
                >
                  {format === key && <span className="w-1 h-1 rounded-full bg-primary" />}
                  <span>
                    {label}
                    <span className="block mt-1 font-sans text-[11px] normal-case tracking-normal text-white/60">{detail}</span>
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <button
        onClick={onExport}
        className="flex items-center gap-2 px-3 sm:px-4 bg-primary font-mono text-[10px] tracking-widest uppercase font-bold text-black hover:opacity-90 transition-opacity"
      >
        <Play className="h-3 w-3" />
        <span className="sr-only sm:not-sr-only">{children}</span>
      </button>
    </div>
  )
}
