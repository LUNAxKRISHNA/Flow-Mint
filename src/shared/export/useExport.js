import { useCallback, useEffect, useRef, useState } from "react"
import { ExportError } from "./exportPages"

/**
 * Runs an export and keeps what `GenerationProgress` shows.
 *
 * `run(total, work)` starts `work({ signal, onProgress })`. Leaving the page cancels it.
 */
export function useExport() {
  const [progress, setProgress] = useState({ isOpen: false, current: 0, total: 0, isZipping: false, isDone: false, error: null })
  const abort = useRef(null) // AbortController of the export in progress

  const run = useCallback(async (total, work) => {
    setProgress({ isOpen: true, current: 0, total, isZipping: false, isDone: false, error: null })
    const controller = new AbortController()
    abort.current = controller
    try {
      await work({
        signal: controller.signal,
        onProgress: (current) => setProgress((prev) => ({ ...prev, current, isZipping: current === total })),
      })
      setProgress((prev) => ({ ...prev, isZipping: false, isDone: true }))
    } catch (err) {
      if (controller.signal.aborted) return
      if (!(err instanceof ExportError)) console.error("Export failed:", err)
      const error = err instanceof ExportError ? err.message : "Export failed. Your work is still here, so you can try again."
      setProgress((prev) => ({ ...prev, isZipping: false, error }))
    }
  }, [])

  const close = useCallback(() => setProgress((prev) => ({ ...prev, isOpen: false })), [])
  const cancel = useCallback(() => {
    abort.current?.abort()
    close()
  }, [close])

  useEffect(() => () => abort.current?.abort(), [])

  return { progress, run, cancel, close }
}
