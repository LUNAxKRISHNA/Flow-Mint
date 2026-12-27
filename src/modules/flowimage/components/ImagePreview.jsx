import { useRef } from "react"
import { Images } from "lucide-react"
import { formatSize } from "@/shared/files/formatSize"
import { isCropped, moveFocus } from "../lib/plan"
import { useOriginal, useResult } from "../lib/usePreview"

/** Shows which parts are see-through. */
const CHECKS = { background: "repeating-conic-gradient(#d4d4d4 0% 25%, #fff 0% 50%) 0 0 / 16px 16px" }

/**
 * One image before and after. The second is made by the same code as the export.
 * @param {Object} props
 * @param {{ image: Object, edit: Object } | undefined} props.item
 * @param {Object} props.plan - From `planImage`
 * @param {"before" | "after"} props.side
 */
export default function ImagePreview({ item, plan, settings, mark, side, onSide, onFocus, children }) {
  const original = useOriginal(item)
  const result = useResult(item, settings, mark)
  const isBefore = side === "before"
  const shown = isBefore ? original : result

  if (!item) {
    return (
      <div className="flex h-full items-center justify-center p-4">
        <div className="flex aspect-square h-full max-h-[320px] flex-col items-center justify-center gap-3 border border-dashed border-foreground/40 bg-white/60 p-6 text-center">
          <Images className="h-9 w-9 text-foreground/60" strokeWidth={1.5} aria-hidden="true" />
          <p className="max-w-[220px] text-sm text-foreground/75">Add an image to see it here.</p>
        </div>
      </div>
    )
  }

  const { image } = item
  const done = result.isCurrent ? result.result : null
  const status = isBefore
    ? `${image.w} × ${image.h} px, ${formatSize(image.file.size)}`
    : result.isCurrent && result.failed ? "This image could not be made. It may be too large for this browser."
    : done ? `${done.w} × ${done.h} px, ${formatSize(done.blob.size)}${done.fits ? "" : ". Still larger than you asked for"}`
    : "Working…"

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex min-h-0 flex-1 items-center justify-center p-4 md:p-10">
        {shown.url && (isBefore
          ? <Original key={image.id} url={shown.url} plan={plan} isCurrent={shown.isCurrent} name={image.name} onFocus={onFocus} />
          : <img src={shown.url} alt={`${image.name}, finished`} style={CHECKS} className={`max-h-full max-w-full object-contain shadow-lg transition-opacity ${shown.isCurrent ? "" : "opacity-60"}`} />)}
      </div>
      <div className="flex shrink-0 flex-col items-center gap-2 px-4 pb-3 md:pb-6">
        <p role="status" className="text-center text-xs tabular-nums text-foreground/80">{status}</p>
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <div role="group" aria-label="Show" className="flex h-9 divide-x divide-foreground/30 rounded-sm border border-foreground/30 bg-card">
            {[["before", "Before"], ["after", "After"]].map(([key, label]) => (
              <button key={key} type="button" aria-pressed={side === key} onClick={() => onSide(key)} className="px-4 text-xs hover:bg-foreground/5 aria-pressed:bg-primary/25 aria-pressed:font-bold">{label}</button>
            ))}
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}

/** The whole image, with a frame around what stays. */
function Original({ url, plan, isCurrent, name, onFocus }) {
  const svgRef = useRef(null)
  const { seen, crop } = plan
  const hasFrame = isCropped(plan)

  const startDrag = (e) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    const target = e.currentTarget
    const start = { x: e.clientX, y: e.clientY }
    const pxPerPx = seen.w / svgRef.current.getBoundingClientRect().width
    const move = (event) => onFocus(moveFocus(plan, (event.clientX - start.x) * pxPerPx, (event.clientY - start.y) * pxPerPx))
    const stop = () => {
      target.removeEventListener("pointermove", move)
      target.removeEventListener("pointerup", stop)
      target.removeEventListener("pointercancel", stop)
    }
    target.addEventListener("pointermove", move)
    target.addEventListener("pointerup", stop)
    target.addEventListener("pointercancel", stop)
  }

  return (
    <svg ref={svgRef} role="img" aria-label={`${name}, original`} viewBox={`0 0 ${seen.w} ${seen.h}`} width={seen.w} height={seen.h} style={CHECKS} className="h-auto max-h-full w-auto max-w-full shadow-lg">
      {isCurrent && <image href={url} width={seen.w} height={seen.h} preserveAspectRatio="none" />}
      {hasFrame && (
        <>
          <path d={`M0 0H${seen.w}V${seen.h}H0ZM${crop.x} ${crop.y}V${crop.y + crop.h}H${crop.x + crop.w}V${crop.y}Z`} fill="black" fillOpacity={0.55} fillRule="evenodd" />
          <rect
            x={crop.x} y={crop.y} width={crop.w} height={crop.h}
            fill="transparent" strokeWidth={3} vectorEffect="non-scaling-stroke"
            className="cursor-move touch-none stroke-primary"
            onPointerDown={startDrag}
          />
        </>
      )}
    </svg>
  )
}
