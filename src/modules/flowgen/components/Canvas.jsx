import { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react"
import DataPreview from "./DataPreview"
import { CANVAS_MARGIN, clampToCanvas, fitZoom, snapToCentre } from "../lib/geometry"

const MAX_CANVAS_W = 900
const DRAG_START = 3 // screen px the pointer moves before a press becomes a drag
const SNAP_DISTANCE = 6 // screen px

export default function Canvas({
  templateImage,
  placeholders,
  selectedId,
  onSelectId,
  onPositionChange,
  onResize,
  onPropertyChange,
  onCanvasSizeChange,
  onFitZoomChange,
  previewRow = null,
  mappings,
  zoom = 1,
}) {
  const [guides, setGuides] = useState({ x: false, y: false })
  const [canvasSize, setCanvasSize] = useState({ w: 794, h: 1123 })
  const scrollerRef = useRef(null)
  const lastZoom = useRef(zoom)

  useEffect(() => {
    if (!templateImage) return
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, MAX_CANVAS_W / img.naturalWidth)
      const newSize = {
        w: Math.round(img.naturalWidth * scale),
        h: Math.round(img.naturalHeight * scale),
      }
      setCanvasSize(newSize)
      onCanvasSizeChange?.(newSize)
    }
    img.src = templateImage
  }, [templateImage, onCanvasSizeChange])

  // Report the zoom that fits the space, which changes with the window
  useEffect(() => {
    const scroller = scrollerRef.current
    const update = () => {
      if (scroller.clientWidth > 0) onFitZoomChange?.(fitZoom(scroller.clientWidth, canvasSize.w))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(scroller)
    return () => observer.disconnect()
  }, [canvasSize.w, onFitZoomChange])

  // Zoom around the middle of the view instead of the top left corner
  useLayoutEffect(() => {
    const before = lastZoom.current
    if (before === zoom) return
    lastZoom.current = zoom
    const scroller = scrollerRef.current
    const { scrollLeft, scrollTop, clientWidth, clientHeight } = scroller
    const leftEdge = (z) => Math.max(CANVAS_MARGIN, (clientWidth - canvasSize.w * z) / 2)
    const x = (scrollLeft + clientWidth / 2 - leftEdge(before)) / before
    const y = (scrollTop + clientHeight / 2 - CANVAS_MARGIN) / before
    scroller.scrollLeft = x * zoom + leftEdge(zoom) - clientWidth / 2
    scroller.scrollTop = y * zoom + CANVAS_MARGIN - clientHeight / 2
  }, [zoom, canvasSize.w])

  return (
    // The stable gutter keeps the width, and so the fitting zoom, the same with and without a scrollbar
    <div ref={scrollerRef} className="flex-1 overflow-auto bg-[#f0f0ee]" style={{ scrollbarGutter: "stable" }}>
      <div
        className="relative flex items-start justify-center w-max min-w-full min-h-full"
        style={{ padding: CANVAS_MARGIN }}
        onClick={() => onSelectId(null)}
      >
        {/* Dot-grid background */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(circle, rgba(57,255,20,0.12) 1px, transparent 1px)`,
            backgroundSize: "24px 24px",
          }}
        />

        {/* Takes up the zoomed size, so that every part can be scrolled to */}
        <div className="shrink-0" style={{ width: canvasSize.w * zoom, height: canvasSize.h * zoom }}>
          {/* Document canvas */}
          <div
            className="relative shadow-2xl overflow-hidden"
            style={{
              width: canvasSize.w,
              height: canvasSize.h,
              background: templateImage ? "transparent" : "#ffffff",
              border: "1px solid rgba(26,26,26,0.12)",
              transform: `scale(${zoom})`,
              transformOrigin: "top left",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {templateImage ? (
              <img
                src={templateImage}
                alt="Template"
                draggable={false}
                className="absolute inset-0 w-full h-full object-fill select-none pointer-events-none"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center opacity-20">
                  <svg width="48" height="48" viewBox="0 0 48 48" fill="none" className="mx-auto mb-3">
                    <rect x="8" y="8" width="32" height="32" rx="2" stroke="#1a1a1a" strokeWidth="1.5" />
                    <path d="M24 18v12M18 24h12" stroke="#39FF14" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                  <p className="text-xs font-mono tracking-widest text-foreground/40 uppercase">No template loaded</p>
                  <p className="text-[10px] font-mono text-foreground/25 mt-1">Go back to upload one</p>
                </div>
              </div>
            )}

            {/* Corner coordinate markers */}
            <span className="absolute top-1 left-1 font-mono text-[7px] text-[#39FF14]/30">[0,0]</span>
            <span className="absolute top-1 right-1 font-mono text-[7px] text-[#39FF14]/30">[{canvasSize.w},0]</span>
            <span className="absolute bottom-1 left-1 font-mono text-[7px] text-[#39FF14]/30">[0,{canvasSize.h}]</span>
            <span className="absolute bottom-1 right-1 font-mono text-[7px] text-[#39FF14]/30">[{canvasSize.w},{canvasSize.h}]</span>

            {previewRow && (
              <DataPreview row={previewRow} placeholders={placeholders} mappings={mappings} canvasSize={canvasSize} />
            )}

            {/* Centre lines, while a field is snapped to them */}
            {guides.x && <div className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-[#39FF14] z-30 pointer-events-none" />}
            {guides.y && <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[#39FF14] z-30 pointer-events-none" />}

            {placeholders.map((ph) => (
              <DraggablePlaceholder
                key={ph.id}
                ph={ph}
                isSelected={selectedId === ph.id}
                onSelect={() => onSelectId(ph.id)}
                onPositionChange={onPositionChange}
                onResize={onResize}
                onPropertyChange={onPropertyChange}
                onGuidesChange={setGuides}
                showLabel={!previewRow}
                canvasSize={canvasSize}
                zoom={zoom}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Draggable + Resizable + Inline-Editable Placeholder ────────────────────

function DraggablePlaceholder({
  ph,
  isSelected,
  onSelect,
  onPositionChange,
  onResize,
  onPropertyChange,
  onGuidesChange,
  showLabel,
  canvasSize,
  zoom,
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [isResizing, setIsResizing] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [editValue, setEditValue] = useState(ph.key)
  const inputRef = useRef(null)
  const resizeState = useRef(null)
  const dragState = useRef(null)

  // Auto-focus & select text when editing starts
  useEffect(() => {
    if (isEditing) {
      requestAnimationFrame(() => {
        inputRef.current?.focus()
        inputRef.current?.select()
      })
    }
  }, [isEditing])

  const commitEdit = useCallback(() => {
    const trimmed = editValue.trim()
    if (trimmed && trimmed !== ph.key) {
      onPropertyChange(ph.id, "key", trimmed)
    }
    setIsEditing(false)
  }, [editValue, ph.key, ph.id, onPropertyChange])

  // ── Corner resize via raw pointer events ─────────────────────────────────
  const handleResizePointerDown = useCallback((corner, e) => {
    e.stopPropagation()   // stop canvas click
    e.preventDefault()    // prevent text selection

    // Capture pointer so move/up fire even if cursor leaves the handle
    e.currentTarget.setPointerCapture(e.pointerId)

    setIsResizing(true)   // disable dragging while we resize
    const gesture = `resize-${e.timeStamp}` // the whole resize is one undo step

    resizeState.current = {
      corner,
      startX: e.clientX,
      startY: e.clientY,
      startW: ph.width,
      startH: ph.height,
      startPx: ph.x,
      startPy: ph.y,
    }

    const onPointerMove = (ev) => {
      const r = resizeState.current
      if (!r) return

      const dx = (ev.clientX - r.startX) / zoom
      const dy = (ev.clientY - r.startY) / zoom

      let newX = r.startPx
      let newY = r.startPy
      let newW = r.startW
      let newH = r.startH

      switch (r.corner) {
        case "br":
          newW = Math.max(60, r.startW + dx)
          newH = Math.max(24, r.startH + dy)
          break
        case "bl":
          newW = Math.max(60, r.startW - dx)
          newX = r.startPx + (r.startW - newW)
          newH = Math.max(24, r.startH + dy)
          break
        case "tr":
          newW = Math.max(60, r.startW + dx)
          newH = Math.max(24, r.startH - dy)
          newY = r.startPy + (r.startH - newH)
          break
        case "tl":
          newW = Math.max(60, r.startW - dx)
          newX = r.startPx + (r.startW - newW)
          newH = Math.max(24, r.startH - dy)
          newY = r.startPy + (r.startH - newH)
          break
      }

      // Clamp to canvas bounds
      newX = Math.max(0, Math.min(canvasSize.w - newW, newX))
      newY = Math.max(0, Math.min(canvasSize.h - newH, newY))

      onResize(ph.id, { x: newX, y: newY, width: newW, height: newH }, gesture)
    }

    const onPointerUp = () => {
      resizeState.current = null
      setIsResizing(false)
      document.removeEventListener("pointermove", onPointerMove)
      document.removeEventListener("pointerup", onPointerUp)
    }

    document.addEventListener("pointermove", onPointerMove)
    document.addEventListener("pointerup", onPointerUp)
  }, [ph, canvasSize, onResize, zoom])

  // ── Manual Dragging via pointer events ──────────────────────────────────
  const handleDragPointerDown = useCallback((e) => {
    if (isEditing || isResizing) return
    e.stopPropagation()
    onSelect()

    // Capture pointer
    e.currentTarget.setPointerCapture(e.pointerId)
    const gesture = `drag-${e.timeStamp}` // the whole drag is one undo step

    dragState.current = {
      startX: e.clientX,
      startY: e.clientY,
      startPx: ph.x,
      startPy: ph.y,
      hasMoved: false,
    }

    const onPointerMove = (ev) => {
      const d = dragState.current
      if (!d) return

      const dx = ev.clientX - d.startX
      const dy = ev.clientY - d.startY
      if (!d.hasMoved) {
        if (Math.hypot(dx, dy) < DRAG_START) return
        d.hasMoved = true
        setIsDragging(true)
      }

      const pointer = { x: d.startPx + dx / zoom, y: d.startPy + dy / zoom }
      const snapDistance = ev.altKey ? -1 : SNAP_DISTANCE / zoom // Alt turns snapping off
      const snapped = snapToCentre(pointer, ph, canvasSize, snapDistance)
      const { x, y } = clampToCanvas(snapped, ph, canvasSize)
      onGuidesChange({ x: snapped.snappedX, y: snapped.snappedY })
      onPositionChange(ph.id, x, y, gesture)
    }

    const onPointerUp = () => {
      dragState.current = null
      setIsDragging(false)
      onGuidesChange({ x: false, y: false })
      document.removeEventListener("pointermove", onPointerMove)
      document.removeEventListener("pointerup", onPointerUp)
    }

    document.addEventListener("pointermove", onPointerMove)
    document.addEventListener("pointerup", onPointerUp)
  }, [isEditing, isResizing, onSelect, ph, zoom, canvasSize, onPositionChange, onGuidesChange])

  const fontWeight = ph.fontWeight === "Bold" ? 700 : ph.fontWeight === "Medium" ? 500 : 400

  return (
    <div
      data-ph-id={ph.id}
      className="absolute select-none group"
      style={{
        width: ph.width,
        height: ph.height,
        left: 0,
        top: 0,
        transform: `translate(${ph.x}px, ${ph.y}px)`,
        zIndex: isSelected ? 20 : 10,
        cursor: isEditing ? "text" : isDragging ? "grabbing" : "grab",
        // Smooth transition only when NOT dragging or resizing (e.g. sidebar edits)
        transition: isDragging || isResizing ? "none" : "transform 0.2s ease-out, width 0.2s ease-out, height 0.2s ease-out",
      }}
      onPointerDown={handleDragPointerDown}
      onDoubleClick={(e) => {
        e.stopPropagation()
        onSelect()
        setEditValue(ph.key)
        setIsEditing(true)
      }}
    >
      {/* Main field box */}
      <div
        className="relative w-full h-full flex items-center px-2 overflow-hidden"
        style={{
          border: isEditing
            ? "1.5px solid #39FF14"
            : isSelected
            ? "1.5px solid #39FF14"
            : "1.5px dashed rgba(57,255,20,0.45)",
          background: isEditing
            ? "rgba(57,255,20,0.12)"
            : isSelected
            ? "rgba(57,255,20,0.08)"
            : "rgba(57,255,20,0.04)",
          backdropFilter: showLabel ? "blur(1px)" : "none", // would blur the preview
          transition: "all 0.2s ease-out",
        }}
      >
        {isEditing ? (
          /* ── Inline rename input ─────────────────────────────────── */
          <input
            ref={inputRef}
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={commitEdit}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitEdit()
              if (e.key === "Escape") { setEditValue(ph.key); setIsEditing(false) }
            }}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            className="w-full bg-transparent border-none outline-none font-mono"
            style={{
              fontSize: ph.fontSize,
              fontFamily: `${ph.fontFamily}, Inter, sans-serif`,
              fontWeight,
              textAlign: ph.align,
              color: "#39FF14",
              caretColor: "#39FF14",
              letterSpacing: "0.02em",
              fontStyle: ph.fontStyle,
            }}
          />
        ) : (
          /* ── Placeholder key label ───────────────────────────────── */
          showLabel && <span
            className="font-mono leading-none pointer-events-none w-full truncate"
            style={{
              fontSize: ph.fontSize,
              fontFamily: ph.fontFamily,
              fontWeight,
              textAlign: ph.align,
              color: isSelected ? "#39FF14" : "rgba(57,255,20,0.75)",
              textShadow: isSelected ? "0 0 8px rgba(57,255,20,0.4)" : "none",
              fontStyle: ph.fontStyle,
            }}
          >
            {`{{${ph.key}}}`}
          </span>
        )}
      </div>

      {/* ── Resize corner handles (only when selected) ─────────────────── */}
      {isSelected && (
        <>
          <Handle pos="tl" onPointerDown={(e) => handleResizePointerDown("tl", e)} />
          <Handle pos="tr" onPointerDown={(e) => handleResizePointerDown("tr", e)} />
          <Handle pos="bl" onPointerDown={(e) => handleResizePointerDown("bl", e)} />
          <Handle pos="br" onPointerDown={(e) => handleResizePointerDown("br", e)} />
        </>
      )}

      {/* ── Coordinate + size readout ──────────────────────────────────── */}
      {isSelected && (
        <span
          className="absolute -top-5 left-0 font-mono text-[9px] whitespace-nowrap pointer-events-none"
          style={{ color: "rgba(57,255,20,0.6)" }}
        >
          [{Math.round(ph.x)}, {Math.round(ph.y)}] {Math.round(ph.width)}×{Math.round(ph.height)}
        </span>
      )}

      {/* ── Double-click hint (unselected hover) ───────────────────────── */}
      {!isSelected && (
        <span
          className="absolute -bottom-5 left-0 font-mono text-[8px] whitespace-nowrap pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity"
          style={{ color: "rgba(57,255,20,0.4)" }}
        >
          dbl-click to rename
        </span>
      )}

      {/* ── Editing mode tooltip ───────────────────────────────────────── */}
      {isEditing && (
        <span
          className="absolute -bottom-5 left-0 font-mono text-[8px] whitespace-nowrap pointer-events-none"
          style={{ color: "rgba(57,255,20,0.6)" }}
        >
          Enter to confirm · Esc to cancel
        </span>
      )}
    </div>
  )
}

// ─── Corner resize handle ────────────────────────────────────────────────────

function Handle({ pos, onPointerDown }) {
  const posMap = {
    tl: { top: -5, left: -5, cursor: "nwse-resize" },
    tr: { top: -5, right: -5, cursor: "nesw-resize" },
    bl: { bottom: -5, left: -5, cursor: "nesw-resize" },
    br: { bottom: -5, right: -5, cursor: "nwse-resize" },
  }
  const { cursor, ...posStyle } = posMap[pos]

  return (
    <div
      className="absolute w-3 h-3 rounded-full bg-white border-2 border-[#39FF14] z-30"
      style={{
        ...posStyle,
        cursor,
        boxShadow: "0 0 6px rgba(57,255,20,0.6)",
      }}
      onPointerDown={onPointerDown}
    />
  )
}
