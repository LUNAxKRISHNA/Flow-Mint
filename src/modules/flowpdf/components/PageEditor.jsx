import { useEffect, useRef, useState } from "react"
import { LINE_HEIGHT } from "../lib/drawText"
import { resizeItem, unplace } from "../lib/items"
import { seenSize } from "../lib/sheet"
import { measureItem } from "../lib/useDrawings"
import PlacedPage from "./PlacedPage"

const DRAG_START = 3 // px; less is a click
const LARGEST = 2 // px per pt
const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]]
const NAMES = { image: "Image", signature: "Signature" }

/** Follow the pointer until it is released. `onEnd` is told whether the gesture counts. */
function followPointer(e, onMove, onEnd) {
  const start = { x: e.clientX, y: e.clientY }
  const move = (event) => { if (event.pointerId === e.pointerId) onMove(event.clientX - start.x, event.clientY - start.y) }
  const stop = (event) => {
    if (event.pointerId !== e.pointerId) return
    document.removeEventListener("pointermove", move)
    document.removeEventListener("pointerup", stop)
    document.removeEventListener("pointercancel", stop)
    onEnd(event.type === "pointerup")
  }
  document.addEventListener("pointermove", move)
  document.addEventListener("pointerup", stop)
  document.addEventListener("pointercancel", stop)
}

/**
 * One page, with the items on it to select, move, and resize.
 * @param {Object} props
 * @param {Object} props.page       - As shown, with `items` from `placeItem`
 * @param {Object[]} props.items    - The same items as they are stored
 * @param {string | null} props.editingId - The text that is being typed
 * @param {(item: Object, changes: Object) => void} props.onMove - The changes are stored as they are
 * @param {(item: Object, text: string) => void} props.onText - When typing ends
 */
export default function PageEditor({ page, items, file, mark, label, selectedId, editingId, onSelect, onEdit, onMove, onText, children }) {
  const areaRef = useRef(null)
  const [area, setArea] = useState(null)
  const [draft, setDraft] = useState(null) // { id, x, y, scale } while an item is dragged

  useEffect(() => {
    const observer = new ResizeObserver(([{ contentRect }]) => setArea({ w: contentRect.width, h: contentRect.height }))
    observer.observe(areaRef.current)
    return () => observer.disconnect()
  }, [])

  const seen = seenSize(page)
  const zoom = area ? Math.min(LARGEST, area.w / seen.w, area.h / seen.h) : 0
  const placed = page.items.map((item) => {
    if (item.id !== draft?.id) return item
    const factor = draft.scale / item.scale
    return { ...item, ...draft, w: item.w * factor, h: item.h * factor }
  })

  const startMove = (e, item, spot) => {
    if (e.button !== 0) return
    e.stopPropagation()
    onSelect(item.id)
    let next = null
    followPointer(e, (dx, dy) => {
      if (!next && Math.hypot(dx, dy) < DRAG_START) return
      next = { x: Math.min(seen.w, Math.max(0, spot.x + dx / zoom)), y: Math.min(seen.h, Math.max(0, spot.y + dy / zoom)) }
      setDraft({ id: item.id, scale: spot.scale, ...next })
    }, (counts) => {
      setDraft(null)
      if (counts && next) onMove(item, unplace(next, page))
    })
  }

  const startResize = (e, item, spot, corner) => {
    if (e.button !== 0) return
    e.stopPropagation()
    e.preventDefault()
    let next = null
    followPointer(e, (dx, dy) => {
      const { x, y, ...size } = resizeItem(item, spot, corner, dx / zoom, dy / zoom)
      const [[key, value]] = Object.entries(size)
      next = { x, y, size }
      setDraft({ id: item.id, x, y, scale: (spot.scale * value) / item[key] })
    }, (counts) => {
      setDraft(null)
      if (counts && next) onMove(item, { ...next.size, ...unplace(next, page) })
    })
  }

  return (
    <div className="flex h-full min-h-0 flex-col" onPointerDown={() => onSelect(null)}>
      <div className="min-h-0 flex-1 overflow-hidden p-4 md:p-10">
        <div ref={areaRef} className="flex h-full w-full items-center justify-center">
          {zoom > 0 && (
            <div role="group" aria-label={label} className="relative shrink-0 shadow-lg" style={{ width: seen.w * zoom, height: seen.h * zoom }}>
              <svg viewBox={`0 0 ${seen.w} ${seen.h}`} className="absolute inset-0 h-full w-full select-none" aria-hidden="true">
                <PlacedPage place={{ x: 0, y: 0, ...seen }} page={{ ...page, items: placed }} file={file} mark={mark} hiddenId={editingId} />
              </svg>
              {placed.map((spot, i) => {
                const item = items[i]
                const isSelected = item.id === selectedId
                const box = {
                  left: spot.x * zoom, top: spot.y * zoom, width: spot.w * zoom, height: spot.h * zoom,
                  transform: `translate(-50%, -50%) rotate(${spot.angle}deg)`,
                }
                if (item.id === editingId) return <TextBox key={item.id} item={item} spot={spot} zoom={zoom} onDone={(text) => onText(item, text)} />
                return (
                  <div key={item.id}>
                    <div
                      role="button"
                      tabIndex={0}
                      aria-label={item.kind === "text" ? `Text: ${item.text}` : NAMES[item.kind]}
                      aria-pressed={isSelected}
                      className={`absolute cursor-move touch-none select-none outline-offset-2 ${isSelected ? "z-10 outline outline-2 outline-primary-ink" : "outline-dashed outline-1 outline-foreground/40 hover:outline-2 hover:outline-foreground"}`}
                      style={box}
                      onPointerDown={(e) => startMove(e, item, spot)}
                      onDoubleClick={() => { if (item.kind === "text") onEdit(item.id) }}
                      onFocus={() => { if (!isSelected) onSelect(item.id) }}
                      onKeyDown={(e) => {
                        if (e.key !== "Enter" || item.kind !== "text") return
                        e.preventDefault()
                        onEdit(item.id)
                      }}
                    />
                    {isSelected && CORNERS.map((corner) => {
                      const [w, h] = spot.angle % 180 ? [spot.h, spot.w] : [spot.w, spot.h]
                      return (
                        <span
                          key={corner.join()}
                          data-corner={corner.join()}
                          className={`absolute z-20 flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 touch-none items-center justify-center ${corner[0] === corner[1] ? "cursor-nwse-resize" : "cursor-nesw-resize"}`}
                          style={{ left: (spot.x + (corner[0] * w) / 2) * zoom + corner[0] * 3, top: (spot.y + (corner[1] * h) / 2) * zoom + corner[1] * 3 }}
                          onPointerDown={(e) => startResize(e, item, spot, corner)}
                        >
                          <span className="h-2.5 w-2.5 border-2 border-primary-ink bg-white" />
                        </span>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-center gap-x-2 px-4 pb-3 md:pb-6">{children}</div>
    </div>
  )
}

/** Type a text where it is. It ends when the box loses focus, or with Escape. */
function TextBox({ item, spot, zoom, onDone }) {
  const ref = useRef(null)
  const [text, setText] = useState(item.text)
  useEffect(() => {
    ref.current.focus()
    ref.current.select()
  }, [])

  const size = item.size * zoom
  const { w, h } = measureItem({ ...item, text })
  return (
    <div className="absolute z-20" style={{ left: spot.x * zoom, top: spot.y * zoom, width: spot.w * zoom, height: spot.h * zoom, transform: `translate(-50%, -50%) rotate(${spot.angle}deg)` }}>
      <textarea
        ref={ref}
        aria-label="Text"
        value={text}
        maxLength={2000}
        spellCheck={false}
        onPointerDown={(e) => e.stopPropagation()}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Escape") e.currentTarget.blur() }}
        onBlur={() => onDone(text)}
        className="absolute left-0 top-0 block resize-none overflow-hidden border-0 bg-white/80 p-0 outline outline-2 outline-offset-2 outline-primary-ink"
        style={{
          fontFamily: `"${item.font}", "Space Grotesk", sans-serif`,
          fontSize: size,
          fontWeight: item.isBold ? 700 : 400,
          fontStyle: item.isItalic ? "italic" : "normal",
          lineHeight: LINE_HEIGHT,
          textAlign: item.align,
          color: item.color,
          width: Math.max(w * spot.scale * zoom, size) + 2, // with space for the cursor
          height: h * spot.scale * zoom,
        }}
      />
    </div>
  )
}
