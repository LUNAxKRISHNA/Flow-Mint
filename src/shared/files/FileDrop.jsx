import { useEffect, useRef, useState } from "react"
import { UploadCloud } from "lucide-react"
import { cn } from "@/lib/utils"

const BUSY_DELAY = 300 // ms; quicker work needs no message

const hasFiles = (e) => e.dataTransfer?.types.includes("Files")

/**
 * A box that takes a file: dropped on it, or picked after a click or key press.
 * @param {Object} props
 * @param {string} props.accept        - For the file picker. Dropped files are not checked.
 * @param {string} props.title
 * @param {string} props.hint
 * @param {string | null} [props.busy] - What is being done with the last file, or null
 * @param {(file: File) => void} [props.onFile]
 * @param {(files: File[]) => void} [props.onFiles] - Instead of `onFile`, to take several at once
 */
export default function FileDrop({ accept, title, hint, busy = null, onFile, onFiles, className }) {
  const inputRef = useRef(null)
  const [isOver, setIsOver] = useState(false)
  const [isSlow, setIsSlow] = useState(false)
  const isBusy = busy !== null

  useEffect(() => {
    if (!isBusy) return
    const timer = setTimeout(() => setIsSlow(true), BUSY_DELAY)
    return () => { clearTimeout(timer); setIsSlow(false) }
  }, [isBusy])

  // A file dropped beside the box would replace the page
  useEffect(() => {
    const block = (e) => {
      if (!hasFiles(e) || e.defaultPrevented) return
      e.preventDefault()
      e.dataTransfer.dropEffect = "none"
    }
    window.addEventListener("dragover", block)
    window.addEventListener("drop", block)
    return () => {
      window.removeEventListener("dragover", block)
      window.removeEventListener("drop", block)
    }
  }, [])

  const take = (fileList) => {
    const files = [...fileList] // the browser empties its own list later
    if (!files.length || isBusy) return
    if (onFiles) onFiles(files)
    else onFile(files[0])
  }

  return (
    <>
      <button
        type="button"
        aria-disabled={isBusy}
        onClick={() => { if (!isBusy) inputRef.current.click() }}
        onDragOver={(e) => {
          if (!hasFiles(e)) return
          e.preventDefault()
          e.dataTransfer.dropEffect = isBusy ? "none" : "copy"
          setIsOver(!isBusy)
        }}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setIsOver(false) }}
        onDrop={(e) => {
          e.preventDefault()
          setIsOver(false)
          take(e.dataTransfer.files)
        }}
        className={cn(
          "group w-full p-6 sm:p-10 flex flex-col items-center justify-center text-center border border-dashed rounded-sm transition-colors",
          isOver ? "border-primary-ink bg-primary/15" : "border-foreground/40 bg-white/60 hover:border-foreground hover:bg-primary/5",
          className
        )}
      >
        <UploadCloud aria-hidden="true" className="h-9 w-9 mb-4 text-foreground/65 group-hover:text-foreground transition-colors" />
        <span role="status" className="font-bold tracking-tight">{isSlow ? `${busy}…` : isOver ? "Drop to open" : title}</span>
        <span className="mt-1.5 text-xs leading-relaxed text-foreground/70 max-w-xs">{hint}</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={Boolean(onFiles)}
        className="hidden"
        onChange={(e) => {
          take(e.target.files)
          e.target.value = "" // lets the same file be picked again after fixing it
        }}
      />
    </>
  )
}
