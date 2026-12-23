import { useCallback, useEffect, useRef, useState } from "react"
import { createAutosaver } from "./autosave"
import { saveProject } from "./projects"

/**
 * Keep a project saved while `data` changes. `data` must be memoised: a new object means a change.
 * With `enabled` false nothing is written, for a browser that blocks storage.
 * @returns {{ status: "saving" | "saved" | "error", error: Error | null, saveNow: () => void }}
 */
export function useAutosave(project, data, enabled = true) {
  const [status, setStatus] = useState("saved")
  const [error, setError] = useState(null)

  const [autosaver] = useState(() => {
    let revision = project.revision
    return createAutosaver({
      save: async (changes) => { revision = await saveProject(project.id, changes, revision) },
      onStatus: (next, err) => {
        setStatus(next)
        // Keep an error on screen until a save works
        if (next !== "saving") setError(err ?? null)
      },
    })
  })

  const lastData = useRef(data)
  useEffect(() => {
    if (!enabled || data === lastData.current) return
    lastData.current = data
    autosaver.change(data)
  }, [autosaver, data, enabled])

  // Write the last changes when leaving the editor, hiding the tab, or closing the page
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") autosaver.flush() }
    const onUnload = (e) => {
      if (!autosaver.hasUnsaved()) return
      autosaver.flush()
      e.preventDefault() // the browser asks before closing, which gives the save time to finish
    }
    document.addEventListener("visibilitychange", onHide)
    window.addEventListener("beforeunload", onUnload)
    return () => {
      document.removeEventListener("visibilitychange", onHide)
      window.removeEventListener("beforeunload", onUnload)
      autosaver.flush()
    }
  }, [autosaver])

  const saveNow = useCallback(() => autosaver.saveNow(data), [autosaver, data])

  return { status, error, saveNow }
}
