import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Checkbox, Choice } from "@/shared/editor/controls"
import FileDrop from "@/shared/files/FileDrop"
import { drawStrokes, PAD, photoToImage, strokesToImage } from "../lib/signature"

const WAYS = { draw: "Draw", photo: "Photo or image" }
const INKS = { "#1a1a1a": "Black", "#1d3f9c": "Blue" }

/**
 * Make a signature.
 * @param {{ last: Object | null, onDone: (image: Object) => void, onClose: () => void }} props - `last` is the
 *   one that was used before
 */
export default function SignatureDialog({ last, onDone, onClose }) {
  const [way, setWay] = useState("draw")
  const [strokes, setStrokes] = useState([])
  const [ink, setInk] = useState(Object.keys(INKS)[0])
  const [withoutPaper, setWithoutPaper] = useState(true)
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState(null)

  const make = async (work, message) => {
    setError(null)
    setBusy("Reading the signature")
    try {
      onDone(await work())
    } catch (err) {
      console.error("Could not make signature:", err)
      setError(message)
      setBusy(null)
    }
  }

  return (
    <Dialog open onOpenChange={(isOpen) => { if (!isOpen) onClose() }}>
      <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-[510px] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add your signature</DialogTitle>
          <DialogDescription>It stays on this device, and is forgotten when you close the tab.</DialogDescription>
        </DialogHeader>
        {last && (
          <div className="flex items-center justify-between gap-3 rounded-sm border border-foreground/20 bg-white p-2 pl-3">
            <img src={last.url} alt="Your last signature" className="max-h-12 min-w-0 max-w-[60%] object-contain" />
            <Button variant="outline" className="h-9 shrink-0 rounded-sm" onClick={() => onDone(last)}>Use this again</Button>
          </div>
        )}
        <Choice label="Make one" options={WAYS} value={way} onChange={(next) => { setWay(next); setError(null) }} />
        {way === "draw" ? (
          <>
            <SignaturePad strokes={strokes} color={ink} onChange={setStrokes} />
            <Choice label="Ink" options={INKS} value={ink} onChange={setInk} />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" className="rounded-sm" disabled={!strokes.length} onClick={() => setStrokes([])}>Clear</Button>
              <Button className="rounded-sm font-bold" disabled={!strokes.length || busy !== null} onClick={() => make(() => strokesToImage(strokes, ink), "The signature could not be made. Try again.")}>Add signature</Button>
            </div>
          </>
        ) : (
          <>
            <FileDrop
              className="p-6 sm:p-6"
              accept="image/png,image/jpeg,image/webp"
              title="Choose a photo of your signature"
              hint="Dark ink on white paper works best"
              busy={busy}
              onFile={(file) => make(() => photoToImage(file, withoutPaper), `No signature could be read from “${file.name}”. Use a PNG, JPG, or WebP image with dark ink on a light background.`)}
            />
            <Checkbox label="Remove the paper behind the ink" checked={withoutPaper} onChange={setWithoutPaper} />
          </>
        )}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <p className="text-xs leading-relaxed text-foreground/70">This is a picture of your signature, not a digital signature with a certificate.</p>
      </DialogContent>
    </Dialog>
  )
}

function SignaturePad({ strokes, color, onChange }) {
  const ref = useRef(null)
  const current = useRef(null) // the line being drawn

  useEffect(() => {
    const canvas = ref.current
    const sharpness = window.devicePixelRatio || 1
    canvas.width = PAD.w * sharpness
    canvas.height = PAD.h * sharpness
    const ctx = canvas.getContext("2d")
    ctx.scale(sharpness, sharpness)
    drawStrokes(ctx, strokes, color)
  }, [strokes, color])

  const pointOf = (e) => {
    const { left, top, width, height } = ref.current.getBoundingClientRect()
    return [((e.clientX - left) / width) * PAD.w, ((e.clientY - top) / height) * PAD.h]
  }
  const handleDown = (e) => {
    if (e.button !== 0 || current.current) return
    e.currentTarget.setPointerCapture(e.pointerId)
    current.current = { pointer: e.pointerId, before: strokes, points: [pointOf(e)] }
    onChange([...strokes, current.current.points])
  }
  const handleMove = (e) => {
    const line = current.current
    if (line?.pointer !== e.pointerId) return
    line.points = [...line.points, pointOf(e)]
    onChange([...line.before, line.points])
  }
  const handleUp = (e) => { if (current.current?.pointer === e.pointerId) current.current = null }

  return (
    <div className="relative">
      <canvas
        ref={ref}
        role="img"
        aria-label="Area to sign in, with a mouse, pen, or finger"
        className="block w-full cursor-crosshair touch-none rounded-sm border border-foreground/40 bg-white"
        style={{ aspectRatio: `${PAD.w} / ${PAD.h}` }}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerCancel={handleUp}
      />
      <span className="pointer-events-none absolute inset-x-8 bottom-[24%] border-b border-foreground/25" aria-hidden="true" />
      {!strokes.length && <span className="pointer-events-none absolute inset-x-0 bottom-[7%] text-center text-xs text-foreground/65" aria-hidden="true">Sign here</span>}
    </div>
  )
}
