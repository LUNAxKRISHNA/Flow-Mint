import { memo, useCallback, useEffect, useRef, useState } from "react"
import { ArrowLeft, ArrowRight, PenLine, RotateCw, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Group } from "@/shared/editor/controls"
import FileDrop from "@/shared/files/FileDrop"
import { ACCEPT } from "../lib/files"
import { usePicture } from "../lib/pictures"

const DRAG_START = 5 // px; less is a click
const SCROLL_EDGE = 48 // px from the top or bottom of the list

/**
 * The files, and every page as a small picture.
 * On a mouse, pages are dragged. Selecting one shows buttons that do the same on touch and keyboard.
 */
export default function PagesPanel({ files, filesById, pages, selectedId, busy, notices, onAdd, onSelect, onMove, onTurn, onRemove }) {
  const listRef = useRef(null)
  const [drag, setDrag] = useState(null) // { id, to }: `to` is the gap where the page would go
  const selectedIndex = pages.findIndex((page) => page.id === selectedId)

  useEffect(() => {
    listRef.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest" })
  }, [selectedIndex])

  const handlePointerDown = useCallback((e, id) => {
    if (e.button !== 0 || e.pointerType === "touch") return // touch scrolls the list
    const start = { x: e.clientX, y: e.clientY }
    let to = null

    const onPointerMove = (event) => {
      if (to === null && Math.hypot(event.clientX - start.x, event.clientY - start.y) < DRAG_START) return
      const panel = listRef.current.closest("aside")
      const { top, bottom } = panel.getBoundingClientRect()
      if (event.clientY < top + SCROLL_EDGE) panel.scrollBy(0, -16)
      if (event.clientY > bottom - SCROLL_EDGE) panel.scrollBy(0, 16)

      const over = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-page]")
      if (over && listRef.current.contains(over)) {
        const { left, width } = over.getBoundingClientRect()
        to = Number(over.dataset.page) + (event.clientX > left + width / 2 ? 1 : 0)
      }
      if (to !== null) setDrag({ id, to })
    }
    const stop = (event) => {
      document.removeEventListener("pointermove", onPointerMove)
      document.removeEventListener("pointerup", stop)
      document.removeEventListener("pointercancel", stop)
      setDrag(null)
      if (event.type === "pointerup" && to !== null) onMove(id, to, true)
    }
    document.addEventListener("pointermove", onPointerMove)
    document.addEventListener("pointerup", stop)
    document.addEventListener("pointercancel", stop)
  }, [onMove])

  const used = files.map((file) => ({ file, count: pages.filter((page) => page.fileId === file.id).length })).filter(({ count }) => count)
  const isSelected = (page) => page.id === selectedId

  return (
    <>
      <Group title="Files">
        <FileDrop
          className="p-4 sm:p-4"
          accept={ACCEPT}
          title="Add PDFs or photos"
          hint="Up to 50 files and 500 pages"
          busy={busy}
          onFiles={onAdd}
        />
        {notices}
        {used.length > 0 && (
          <ul className="divide-y divide-foreground/10 border border-foreground/15 bg-card">
            {used.map(({ file, count }) => (
              <li key={file.id} className="flex items-center gap-1 pl-3">
                <span className="min-w-0 flex-1 py-2">
                  <span className="block truncate text-xs font-medium" title={file.name}>{file.name}</span>
                  <span className="text-[11px] text-foreground/70">{file.isPhoto ? "Photo" : `${count} ${count === 1 ? "page" : "pages"}`}</span>
                </span>
                <PanelButton icon={RotateCw} label={`Turn all pages of ${file.name}`} onClick={() => onTurn((page) => page.fileId === file.id)} />
                <PanelButton icon={Trash2} label={`Remove ${file.name}`} onClick={() => onRemove((page) => page.fileId === file.id)} />
              </li>
            ))}
          </ul>
        )}
      </Group>

      {pages.length > 0 && (
        <section className="p-4">
          <h2 className="text-sm font-bold">Pages</h2>
          <p className="mt-1 text-xs leading-relaxed text-foreground/70">
            Select a page to move, turn, or remove it.<span className="hidden md:inline"> You can also drag it.</span>
          </p>
          <ol ref={listRef} className="mt-4 grid grid-cols-2 gap-3">
            {pages.map((page, i) => (
              <PageTile
                key={page.id}
                page={page}
                file={filesById.get(page.fileId)}
                position={i}
                isSelected={isSelected(page)}
                isDragged={drag?.id === page.id}
                mark={drag?.to === i ? "before" : drag?.to === i + 1 && i % 2 === 1 ? "after" : drag?.to === pages.length && i === pages.length - 1 ? "after" : null}
                onSelect={onSelect}
                onPointerDown={handlePointerDown}
              />
            ))}
          </ol>
        </section>
      )}

      {selectedIndex !== -1 && (
        <div role="group" aria-label="Selected page" className="sticky bottom-0 z-10 flex items-center justify-between gap-1 border-t border-foreground/20 bg-card p-2">
          <PanelButton icon={ArrowLeft} label="Move earlier" disabled={selectedIndex === 0} onClick={() => onMove(selectedId, selectedIndex - 1)} />
          <PositionField key={`${selectedId} ${selectedIndex}`} index={selectedIndex} count={pages.length} onMove={(to) => onMove(selectedId, to)} />
          <PanelButton icon={ArrowRight} label="Move later" disabled={selectedIndex === pages.length - 1} onClick={() => onMove(selectedId, selectedIndex + 1)} />
          <span className="flex">
            <PanelButton icon={RotateCw} label="Turn" onClick={() => onTurn(isSelected)} />
            <PanelButton icon={Trash2} label="Remove" onClick={() => onRemove(isSelected)} />
          </span>
        </div>
      )}
    </>
  )
}

function PanelButton({ icon: Icon, label, ...props }) {
  return <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0" aria-label={label} title={label} {...props}><Icon /></Button>
}

/** Type a number to move a page far away. */
function PositionField({ index, count, onMove }) {
  const [draft, setDraft] = useState(String(index + 1))
  const apply = () => {
    const position = Number.parseInt(draft, 10)
    if (Number.isNaN(position)) setDraft(String(index + 1))
    else {
      setDraft(String(Math.min(Math.max(1, position), count)))
      onMove(position - 1)
    }
  }
  return (
    <label className="flex items-center gap-1.5 text-xs tabular-nums">
      <span className="sr-only">Position</span>
      <input
        value={draft}
        inputMode="numeric"
        maxLength={3}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={(e) => e.target.select()}
        onBlur={apply}
        onKeyDown={(e) => { if (e.key === "Enter") apply() }}
        className="h-9 w-11 rounded-sm border border-foreground/30 bg-background text-center text-sm"
      />
      of {count}
    </label>
  )
}

const PageTile = memo(function PageTile({ page, file, position, isSelected, isDragged, mark, onSelect, onPointerDown }) {
  const ref = useRef(null)
  const [isNear, setIsNear] = useState(false) // pictures are drawn only for pages on screen, or almost
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setIsNear(entry.isIntersecting), { rootMargin: "200px" })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  const { url, failed } = usePicture(file, page.index, isNear)

  return (
    <li ref={ref} data-page={position} className="relative min-w-0">
      {mark && <span aria-hidden="true" className={`absolute inset-y-0 w-1 bg-primary-ink ${mark === "before" ? "-left-2" : "-right-2"}`} />}
      <button
        type="button"
        aria-pressed={isSelected}
        aria-label={`Page ${position + 1}: ${file.isPhoto ? "" : `page ${page.index + 1} of `}${file.name}`}
        onClick={() => onSelect(page.id)}
        onPointerDown={(e) => onPointerDown(e, page.id)}
        onDragStart={(e) => e.preventDefault()} // browsers would drag the picture itself
        className={`block w-full scroll-mb-20 scroll-mt-4 select-none rounded-sm border border-foreground/20 bg-card p-1.5 text-left hover:border-foreground aria-pressed:border-foreground aria-pressed:bg-primary/25 ${isDragged ? "opacity-40" : ""}`}
      >
        <span className="flex aspect-square items-center justify-center overflow-hidden bg-muted">
          {url
            ? <img src={url} alt="" className="max-h-full max-w-full shadow" style={{ transform: `rotate(${page.turn}deg)` }} />
            : <span className="px-2 text-center text-[11px] text-foreground/70">{failed ? "No preview" : ""}</span>}
        </span>
        <span className="mt-1.5 flex gap-1.5 text-[11px]">
          <span className="font-bold tabular-nums">{position + 1}</span>
          <span className="min-w-0 flex-1 truncate text-foreground/70">{file.name}</span>
          {page.items.length > 0 && <PenLine className="h-3.5 w-3.5 shrink-0" role="img" aria-label="Edited" />}
        </span>
      </button>
    </li>
  )
})
