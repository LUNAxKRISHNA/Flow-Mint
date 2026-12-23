import * as m from "framer-motion/m"
import { AnimatePresence } from "framer-motion"
import { EXPORT_FORMATS } from "@/constants/export"
import { Zap, FileArchive, CheckCircle2, AlertCircle, X } from "lucide-react"

/**
 * @param {Object} props
 * @param {boolean} props.isOpen
 * @param {number}  props.current       - How many files are done
 * @param {number}  props.total         - Total files to generate
 * @param {keyof EXPORT_FORMATS} props.format
 * @param {boolean} props.isZipping     - True when putting the final file together
 * @param {boolean} props.isDone        - True when the file has been downloaded
 * @param {string|null} props.error     - Why the export stopped, or null
 * @param {() => void} props.onCancel   - Only active while running
 * @param {() => void} props.onClose    - Only active after done or failed
 */
export default function GenerationProgress({
  isOpen,
  current,
  total,
  format,
  isZipping,
  isDone,
  error,
  onCancel,
  onClose,
}) {
  const pct = total > 0 ? Math.round((current / total) * 100) : 0

  const hasFailed = Boolean(error)
  const { short } = EXPORT_FORMATS[format]
  const isRunning = !isDone && !hasFailed

  const statusLabel = hasFailed
    ? error
    : isDone
    ? `COMPLETE — ${format === "combined-pdf" ? "PDF" : "ZIP"} DOWNLOADED`
    : isZipping
    ? "PUTTING THE FILE TOGETHER..."
    : `PROCESSING RECORD ${current} / ${total}`

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <m.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
          />

          {/* Modal */}
          <m.div
            key="modal"
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6"
          >
            <div
              className="relative w-full max-w-md font-['Space_Grotesk']"
              style={{
                background: "rgba(10,10,10,0.95)",
                border: "1px solid rgba(57,255,20,0.2)",
                backdropFilter: "blur(20px)",
              }}
            >
              {/* Corner marks */}
              <span className="absolute top-0 left-0 w-4 h-4 border-t border-l border-[#39FF14]/50" />
              <span className="absolute top-0 right-0 w-4 h-4 border-t border-r border-[#39FF14]/50" />
              <span className="absolute bottom-0 left-0 w-4 h-4 border-b border-l border-[#39FF14]/50" />
              <span className="absolute bottom-0 right-0 w-4 h-4 border-b border-r border-[#39FF14]/50" />

              {/* Scan line */}
              {isRunning && (
                <m.div
                  className="absolute left-0 right-0 h-px pointer-events-none"
                  style={{ background: "linear-gradient(90deg, transparent, rgba(57,255,20,0.5), transparent)" }}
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
                      style={{ border: "1px solid rgba(57,255,20,0.3)", background: "rgba(57,255,20,0.08)" }}
                    >
                      {hasFailed ? (
                        <AlertCircle className="h-4 w-4 text-red-400" />
                      ) : isDone ? (
                        <CheckCircle2 className="h-4 w-4 text-[#39FF14]" />
                      ) : isZipping ? (
                        <FileArchive className="h-4 w-4 text-[#39FF14]" />
                      ) : (
                        <m.div
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }}
                        >
                          <Zap className="h-4 w-4 text-[#39FF14]" />
                        </m.div>
                      )}
                    </div>
                    <div>
                      <p className="font-mono text-[9px] tracking-[0.2em] text-[#39FF14]/50 uppercase">
                        FLOWMINT — BULK ENGINE
                      </p>
                      <p className="font-mono text-[10px] text-white/60 uppercase tracking-wider">
                        Export as <span className="text-[#39FF14]">{short}</span>
                      </p>
                    </div>
                  </div>

                  {!isRunning && (
                    <button
                      onClick={onClose}
                      aria-label="Close"
                      className="opacity-40 hover:opacity-100 transition-opacity text-white"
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
                    style={{ color: isDone ? "#39FF14" : "white" }}
                  >
                    {isDone ? "100" : pct}
                    <span className="text-2xl text-white/30">%</span>
                  </m.p>
                </div>

                {/* Progress bar */}
                <div className="h-px w-full mb-4 relative overflow-hidden" style={{ background: "rgba(255,255,255,0.08)" }}>
                  <m.div
                    className="absolute top-0 left-0 h-full"
                    style={{ background: "linear-gradient(90deg, rgba(57,255,20,0.5), #39FF14)" }}
                    animate={{ width: isDone ? "100%" : `${pct}%` }}
                    transition={{ duration: 0.3 }}
                  />
                  {/* Shimmer */}
                  {isRunning && (
                    <m.div
                      className="absolute top-0 h-full w-16 pointer-events-none"
                      style={{ background: "linear-gradient(90deg, transparent, rgba(57,255,20,0.6), transparent)" }}
                      animate={{ left: ["-10%", "110%"] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                    />
                  )}
                </div>

                {/* Status */}
                <p className="font-mono text-[10px] tracking-[0.15em] uppercase"
                  role={hasFailed ? "alert" : undefined}
                  style={{ color: hasFailed ? "#f87171" : isDone ? "rgba(57,255,20,0.8)" : "rgba(255,255,255,0.35)" }}
                >
                  {statusLabel}
                </p>

                {/* Stats row */}
                <div className="grid grid-cols-3 gap-3 mt-6">
                  {[
                    [format === "combined-pdf" ? "PAGES" : "FILES", isDone ? total : current],
                    ["TOTAL", total],
                    ["FORMAT", short],
                  ].map(([k, v]) => (
                    <div
                      key={k}
                      className="p-3"
                      style={{ border: "1px solid rgba(57,255,20,0.1)", background: "rgba(57,255,20,0.04)" }}
                    >
                      <p className="font-mono text-[8px] text-white/25 uppercase tracking-widest mb-1">{k}</p>
                      <p className="font-mono text-sm font-bold" style={{ color: "#39FF14" }}>{v}</p>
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
        </>
      )}
    </AnimatePresence>
  )
}
