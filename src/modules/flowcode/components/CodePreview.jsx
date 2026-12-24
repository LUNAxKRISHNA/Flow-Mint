import { CircleCheck, QrCode } from "lucide-react"
import WarningNote from "@/shared/page/WarningNote"
import { layers } from "@/shared/qr/output"
import { toSvgPath } from "@/shared/qr/path"

const PREVIEW_WIDTH = 520 // px, smaller where there is less space
const CHECKERBOARD = "repeating-conic-gradient(hsl(var(--foreground) / 0.12) 0 25%, white 0 50%) 0 0 / 20px 20px"

/** The code as it will be exported, and whether phones should be able to read it. */
export default function CodePreview({ drawing, message, warnings, children }) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex min-h-0 flex-1 items-center justify-center p-4 md:p-10">
        {drawing ? (
          <svg
            role="img"
            aria-label="Preview of the QR code"
            viewBox={`0 0 ${drawing.width} ${drawing.height}`}
            width={PREVIEW_WIDTH}
            height={(PREVIEW_WIDTH * drawing.height) / drawing.width}
            className="h-auto w-auto max-h-full max-w-full shadow-lg"
            style={{ background: drawing.background ? undefined : CHECKERBOARD }}
          >
            {layers(drawing).map(({ commands, color }, i) => <path key={i} d={toSvgPath(commands)} fill={color} fillRule="evenodd" />)}
            {drawing.logo && <image href={drawing.logo.src} x={drawing.logo.x} y={drawing.logo.y} width={drawing.logo.w} height={drawing.logo.h} />}
          </svg>
        ) : (
          <div className="flex aspect-square h-full max-h-[320px] flex-col items-center justify-center gap-3 border border-dashed border-foreground/40 bg-white/60 p-6 text-center">
            <QrCode className="h-9 w-9 text-foreground/60" strokeWidth={1.5} aria-hidden="true" />
            <p className="max-w-[220px] text-sm text-foreground/75">{message}</p>
          </div>
        )}
      </div>
      <div className="shrink-0 space-y-2 px-4 pb-3 md:px-10 md:pb-6">
        {children && <div className="flex items-center justify-center gap-2">{children}</div>}
        {drawing && warnings.length > 0 && (
          <WarningNote>
            <ul className="space-y-1">{warnings.map(({ id, text }) => <li key={id}>{text}</li>)}</ul>
          </WarningNote>
        )}
        {drawing && warnings.length === 0 && (
          <p role="status" className="flex items-center justify-center gap-2 text-xs text-foreground/75">
            <CircleCheck className="h-4 w-4 shrink-0 text-primary-ink" /> Easy to scan. Test it with a phone before you print.
          </p>
        )}
      </div>
    </div>
  )
}
