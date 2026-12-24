import { FileStack } from "lucide-react"
import { toSvgPath } from "@/shared/qr/path"
import { usePicture } from "../lib/pictures"
import { placeMark } from "@/shared/watermark/watermark"

/**
 * What will be in the PDF. Print sheets use the same plan as the export.
 * @param {Object} props
 * @param {{ w: number, h: number, places: Object[], cuts?: Object[] } | null} props.view
 * @param {Object[]} props.pages    - The ones that `places` count
 * @param {Object | null} props.mark - The watermark, from `readMark`
 * @param {boolean} props.isPaper   - Whether to show the paper behind the pages
 * @param {string} props.label      - For screen readers
 * @param {string} props.message    - Shown when there is nothing to see
 */
export default function PagePreview({ view, pages, filesById, mark, isPaper, label, message, children }) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex min-h-0 flex-1 items-center justify-center p-4 md:p-10">
        {view ? (
          <svg
            role="img"
            aria-label={label}
            viewBox={`0 0 ${view.w} ${view.h}`}
            width={view.w * 1.5}
            height={view.h * 1.5}
            className={`h-auto w-auto max-h-full max-w-full ${isPaper ? "bg-white shadow-lg" : ""}`}
          >
            {view.places.map((place) => {
              const page = pages[place.page]
              return <PlacedPage key={page.id} place={place} page={page} file={filesById.get(page.fileId)} mark={mark} />
            })}
            {view.cuts?.map((cut, i) => <line key={i} {...cut} stroke="#8c8c8c" strokeWidth={0.5} strokeDasharray="4 4" />)}
          </svg>
        ) : (
          <div className="flex aspect-square h-full max-h-[320px] flex-col items-center justify-center gap-3 border border-dashed border-foreground/40 bg-white/60 p-6 text-center">
            <FileStack className="h-9 w-9 text-foreground/60" strokeWidth={1.5} aria-hidden="true" />
            <p className="max-w-[220px] text-sm text-foreground/75">{message}</p>
          </div>
        )}
      </div>
      {view && <div className="flex shrink-0 flex-wrap items-center justify-center gap-x-2 px-4 pb-3 md:pb-6">{children}</div>}
    </div>
  )
}

function PlacedPage({ place: { x, y, w, h }, page, file, mark }) {
  const { url } = usePicture(file, page.index)
  // The picture is not turned yet, so it is placed on its side and then turned around its middle
  const [pictureW, pictureH] = page.turn % 180 ? [h, w] : [w, h]
  const [middleX, middleY] = [x + w / 2, y + h / 2]
  return (
    <>
      <rect x={x} y={y} width={w} height={h} fill="white" />
      {url
        ? <image href={url} x={middleX - pictureW / 2} y={middleY - pictureH / 2} width={pictureW} height={pictureH} preserveAspectRatio="none" transform={`rotate(${page.turn} ${middleX} ${middleY})`} />
        : <rect x={x} y={y} width={w} height={h} className="fill-foreground/5" />}
      {mark && <Mark mark={mark} place={{ x, y, w, h }} />}
      {/* Only here, to show where white pages end */}
      <rect x={x} y={y} width={w} height={h} fill="none" className="stroke-foreground/15" vectorEffect="non-scaling-stroke" />
    </>
  )
}

function Mark({ mark, place }) {
  const { x, y, scale } = placeMark(mark, place)
  return (
    <g opacity={mark.opacity} transform={`translate(${place.x + x} ${place.y + y}) rotate(${-mark.angle}) scale(${scale}) translate(${-mark.w / 2} ${-mark.h / 2})`}>
      {mark.image
        ? <image href={mark.image.url} width={mark.w} height={mark.h} />
        : <path d={toSvgPath(mark.commands)} fill={mark.color} fillRule="evenodd" />}
    </g>
  )
}
