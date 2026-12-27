import { toSvgPath } from "@/shared/qr/path"
import { usePicture } from "../lib/pictures"
import { seenSize } from "../lib/sheet"
import { placeMark } from "@/shared/watermark/watermark"

/** A page as part of an SVG, with everything that goes on it. `hiddenId` is an item to leave out. */
export default function PlacedPage({ place, page, file, mark, hiddenId }) {
  const { x, y, w, h } = place
  const { url } = usePicture(file, page.index)
  // The picture is not turned yet, so it is placed on its side and then turned around its middle
  const [pictureW, pictureH] = page.turn % 180 ? [h, w] : [w, h]
  const [middleX, middleY] = [x + w / 2, y + h / 2]
  const seen = seenSize(page)
  return (
    <>
      <rect x={x} y={y} width={w} height={h} fill="white" />
      {url
        ? <image href={url} x={middleX - pictureW / 2} y={middleY - pictureH / 2} width={pictureW} height={pictureH} preserveAspectRatio="none" transform={`rotate(${page.turn} ${middleX} ${middleY})`} />
        : <rect x={x} y={y} width={w} height={h} className="fill-foreground/5" />}
      {page.items?.length > 0 && (
        <svg x={x} y={y} width={w} height={h} viewBox={`0 0 ${seen.w} ${seen.h}`} preserveAspectRatio="none">
          {page.items.map((item) => item.id !== hiddenId && <Drawing key={item.id} drawing={item.drawing} {...item} />)}
        </svg>
      )}
      {mark && <Mark mark={mark} place={place} />}
      {/* Only here, to show where white pages end */}
      <rect x={x} y={y} width={w} height={h} fill="none" className="stroke-foreground/15" vectorEffect="non-scaling-stroke" />
    </>
  )
}

function Mark({ mark, place }) {
  const { x, y, scale } = placeMark(mark, place)
  return <Drawing drawing={mark} x={place.x + x} y={place.y + y} scale={scale} angle={-mark.angle} />
}

/** `x` and `y` are its middle, and `angle` is clockwise. */
function Drawing({ drawing, x, y, scale, angle }) {
  return (
    <g opacity={drawing.opacity} transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale}) translate(${-drawing.w / 2} ${-drawing.h / 2})`}>
      {drawing.image
        ? <image href={drawing.image.url} width={drawing.w} height={drawing.h} />
        : <path d={toSvgPath(drawing.commands)} fill={drawing.color} fillRule="evenodd" />}
    </g>
  )
}
