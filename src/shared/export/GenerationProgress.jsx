import * as m from "framer-motion/m"
import { AnimatePresence, useReducedMotion } from "framer-motion"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { Zap, FileArchive, CheckCircle2, AlertCircle, X } from "lucide-react"

/**
 * @param {Object} props
 * @param {{ short: string }} props.format - One of the formats of the tool
 * @param {boolean} props.isPdf        - True for a single PDF, false for a ZIP
 * @param {string} [props.result]      - What is downloaded, if it is neither of these
 * @param {boolean} props.isOpen
 * @param {number}  props.current       - How many files are done
 * @param {number}  props.total         - Total files to generate
 * @param {boolean} props.isZipping     - True when putting the final file together
 * @param {boolean} props.isDone        - True when the file has been downloaded
 * @param {string|null} props.error     - Why the export stopped, or null
 * @param {string|null} [props.note]    - More about the result, shown when done
 * @param {() => void} props.onCancel   - Only active while running
 * @param {() => void} props.onClose    - Only active after done or failed
 */
export default function GenerationProgress({
  isOpen,
  current,
  total,
  format,
  isPdf,
  result = isPdf ? "PDF" : "ZIP",
  isZipping,
  isDone,
  error,
  note,
  onCancel,
  onClose,
}) {
  const isStill = useReducedMotion()
  const pct = total > 0 ? Math.round((current / total) * 100) : 0

  const hasFailed = Boolean(error)
  const { short } = format
  const isRunning = !isDone && !hasFailed
  const showLoops = isRunning && !isStill

  const statusLabel = hasFailed
    ? error
    : isDone
    ? `Done. Your ${result} is in your downloads.`
    : isZipping
    ? "Putting the file together…"
    : `Making ${isPdf ? "page" : "file"} ${Math.min(current + 1, total)} of ${total}`

  return (
    <DialogPrimitive.Root open={isOpen} onOpenChange={() => { if (!isRunning) onClose() }}>
      <AnimatePresence>
        {isOpen && (
          <DialogPrimitive.Portal forceMount>
            {/* Backdrop */}
            <DialogPrimitive.Overlay asChild forceMount>
              <m.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
              />
            </DialogPrimitive.Overlay>

            {/* Modal */}
            <DialogPrimitive.Content asChild forceMount aria-describedby={undefined}>
              <m.div
                initial={{ opacity: 0, scale: 0.94, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 10 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                className="fixed inset-0 z-50 flex items-center justify-center p-6"
              >
                <div
                  className="relative w-full max-w-md"
                  style={{
                    background: "rgba(10,10,10,0.95)",
                    border: "1px solid hsl(var(--primary) / 0.2)",
                    backdropFilter: "blur(20px)",
                  }}
                >
                  {/* Corner marks */}
                  <span className="absolute top-0 left-0 w-4 h-4 border-t border-l border-primary/50" />
                  <span className="absolute top-0 right-0 w-4 h-4 border-t border-r border-primary/50" />
                  <span className="absolute bottom-0 left-0 w-4 h-4 border-b border-l border-primary/50" />
                  <span className="absolute bottom-0 right-0 w-4 h-4 border-b border-r border-primary/50" />

                  {/* Scan line */}
                  {showLoops && (
                    <m.div
                      className="absolute left-0 right-0 h-px pointer-events-none"
                      style={{ background: "linear-gradient(90deg, transparent, hsl(var(--primary) / 0.5), transparent)" }}
                      animate={{ top: ["0%", "100%"] }}
                      transition={{ duration: 2, ease: "linear", repeat: Infinity }}
                    />
                  )}

                  <div className="p-5 sm:p-8">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-8 h-8 flex items-center justify-center"
                          style={{ border: "1px solid hsl(var(--primary) / 0.3)", background: "hsl(var(--primary) / 0.08)" }}
                        >
                          {hasFailed ? (
                            <AlertCircle className="h-4 w-4 text-red-400" />
                          ) : isDone ? (
                            <CheckCircle2 className="h-4 w-4 text-primary" />
                          ) : isZipping ? (
                            <FileArchive className="h-4 w-4 text-primary" />
                          ) : (
                            <m.div
                              animate={{ rotate: 360 }}
                              transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }}
                            >
                              <Zap className="h-4 w-4 text-primary" />
                            </m.div>
                          )}
                        </div>
                        <div>
                          <DialogPrimitive.Title className="font-mono text-xs text-primary uppercase tracking-wider">
                            {hasFailed ? "Export stopped" : isDone ? "Export finished" : "Exporting"}
                          </DialogPrimitive.Title>
                          <p className="font-mono text-[10px] text-white/60 uppercase tracking-wider">
                            Format: {short}
                          </p>
                        </div>
                      </div>

                      {!isRunning && (
                        <button
                          onClick={onClose}
                          aria-label="Close"
                          className="h-10 w-10 -m-3 flex items-center justify-center text-white/70 hover:text-white transition-colors"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    {/* Big percentage */}
                    <div className="mb-6">
                      <m.p
                        key={pct}
                        initial={{ opacity: 0.4 }}
                        animate={{ opacity: 1 }}
                        className="font-mono font-bold text-[52px] sm:text-[72px] leading-none tracking-tight"
                        style={{ color: isDone ? "hsl(var(--primary))" : "white" }}
                      >
                        {isDone ? "100" : pct}
                        <span className="text-2xl text-white/60">%</span>
                      </m.p>
                    </div>

                    {/* Progress bar */}
                    <div className="h-px w-full mb-4 relative overflow-hidden" style={{ background: "rgba(255,255,255,0.08)" }}>
                      <m.div
                        className="absolute top-0 left-0 h-full"
                        style={{ background: "linear-gradient(90deg, hsl(var(--primary) / 0.5), hsl(var(--primary)))" }}
                        animate={{ width: isDone ? "100%" : `${pct}%` }}
                        transition={{ duration: 0.3 }}
                      />
                      {/* Shimmer */}
                      {showLoops && (
                        <m.div
                          className="absolute top-0 h-full w-16 pointer-events-none"
                          style={{ background: "linear-gradient(90deg, transparent, hsl(var(--primary) / 0.6), transparent)" }}
                          animate={{ left: ["-10%", "110%"] }}
                          transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                        />
                      )}
                    </div>

                    {/* Status */}
                    <p className="text-sm"
                      role={hasFailed ? "alert" : undefined}
                      style={{ color: hasFailed ? "#f87171" : isDone ? "hsl(var(--primary))" : "rgba(255,255,255,0.7)" }}
                    >
                      {statusLabel}
                    </p>
                    {isDone && note && <p role="status" className="mt-2 text-sm text-white/80">{note}</p>}

                    {/* Stats row */}
                    <div className="grid grid-cols-3 gap-3 mt-6">
                      {[
                        [isPdf ? "PAGES" : "FILES", isDone ? total : current],
                        ["TOTAL", total],
                        ["FORMAT", short],
                      ].map(([k, v]) => (
                        <div
                          key={k}
                          className="p-3"
                          style={{ border: "1px solid hsl(var(--primary) / 0.1)", background: "hsl(var(--primary) / 0.04)" }}
                        >
                          <p className="font-mono text-[10px] text-white/60 uppercase tracking-widest mb-1">{k}</p>
                          <p className="font-mono text-sm font-bold" style={{ color: "hsl(var(--primary))" }}>{v}</p>
                        </div>
                      ))}
                    </div>

                    {isRunning && (
                      <button
                        onClick={onCancel}
                        className="mt-6 w-full h-10 text-sm text-white/80 border border-white/20 hover:bg-white/10 hover:text-white transition-colors"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </m.div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        )}
      </AnimatePresence>
    </DialogPrimitive.Root>
  )
}
