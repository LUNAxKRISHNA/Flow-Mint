import { useEffect, useRef } from "react"

const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
const NOT_TYPED_INTO = ["checkbox", "color", "button"]

/** Text boxes keep their own undo and arrow keys. */
function isTextBox(el) {
  return el.isContentEditable || el.tagName === "TEXTAREA" || (el.tagName === "INPUT" && !NOT_TYPED_INTO.includes(el.type))
}

/** Keyboard shortcuts for the editor. `isPaused` turns them off while a dialog is open. */
export function useEditorShortcuts(options) {
  const latest = useRef(options)
  useEffect(() => { latest.current = options })

  useEffect(() => {
    const onKeyDown = (e) => {
      const { isPaused, hasSelection, ...actions } = latest.current
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
      const run = (action) => {
        e.preventDefault()
        action?.()
      }
      if (isPaused) return

      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        if (key === "s") return run(actions.onSave)
        if (isTextBox(e.target)) return
        if (key === "z") return run(e.shiftKey ? actions.onRedo : actions.onUndo)
        if (key === "y") return run(actions.onRedo)
        if (key === "d" && hasSelection) return run(actions.onDuplicate)
        return
      }

      if (!hasSelection || e.altKey || isTextBox(e.target) || e.target.tagName === "SELECT") return
      if (key === "Delete" || key === "Backspace") return run(actions.onDelete)
      if (key === "Escape") return run(actions.onDeselect)
      if (ARROWS[key]) {
        const step = e.shiftKey ? 10 : 1
        const [dx, dy] = ARROWS[key]
        run(() => actions.onNudge(dx * step, dy * step))
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])
}
