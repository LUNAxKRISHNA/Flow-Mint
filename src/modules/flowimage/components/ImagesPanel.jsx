import { memo, useEffect, useRef } from "react"
import { RotateCw, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Group } from "@/shared/editor/controls"
import FileDrop from "@/shared/files/FileDrop"
import { formatSize } from "@/shared/files/formatSize"
import { ACCEPT } from "../lib/addImages"

/**
 * Every image as a small picture, and what became of it in the last export.
 * @param {Object} props
 * @param {{ image: Object, edit: Object }[]} props.items
 * @param {Object[] | null} props.results - One per image, from `exportBatch`, or null if something has changed since
 */
export default function ImagesPanel({ items, results, selectedId, busy, notices, onAdd, onSelect, onTurn, onRemove, onRemoveAll }) {
  const listRef = useRef(null)
  const selected = items.find(({ image }) => image.id === selectedId)

  useEffect(() => {
    listRef.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest" })
  }, [selectedId])

  return (
    <>
      <Group title="Images">
        <FileDrop className="p-4 sm:p-4" accept={ACCEPT} title="Add images" hint="Up to 200, with 25 MB each" busy={busy} onFiles={onAdd} />
        {notices}
      </Group>
      {items.length > 0 && (
        <section className="p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold">{items.length} {items.length === 1 ? "image" : "images"}</h2>
            <button type="button" onClick={onRemoveAll} className="h-8 text-xs underline underline-offset-4 hover:no-underline">Remove all</button>
          </div>
          <ol ref={listRef} className="mt-3 grid grid-cols-2 gap-3">
            {items.map(({ image, edit }, i) => (
              <ImageTile key={image.id} image={image} turn={edit.turn} result={results?.[i]} isSelected={image.id === selectedId} onSelect={onSelect} />
            ))}
          </ol>
        </section>
      )}
      {selected && (
        <div role="group" aria-label="Selected image" className="sticky bottom-0 z-10 flex items-center justify-between gap-2 border-t border-foreground/20 bg-card p-2 pl-4">
          <span className="min-w-0 truncate text-xs">{selected.image.name}</span>
          <span className="flex shrink-0">
            <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Turn" title="Turn" onClick={() => onTurn(selectedId)}><RotateCw /></Button>
            <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Remove" title="Remove" onClick={() => onRemove(selectedId)}><Trash2 /></Button>
          </span>
        </div>
      )}
    </>
  )
}

const ImageTile = memo(function ImageTile({ image, turn, result, isSelected, onSelect }) {
  const { file, name, url, w, h } = image
  return (
    <li className="min-w-0">
      <button
        type="button"
        aria-pressed={isSelected}
        onClick={() => onSelect(image.id)}
        className="block w-full scroll-mb-20 scroll-mt-4 rounded-sm border border-foreground/20 bg-card p-1.5 text-left hover:border-foreground aria-pressed:border-foreground aria-pressed:bg-primary/25"
      >
        <span className="flex aspect-square items-center justify-center overflow-hidden bg-muted">
          <img src={url} alt="" loading="lazy" className="max-h-full max-w-full" style={{ transform: `rotate(${turn}deg)` }} />
        </span>
        <span className="mt-1.5 block truncate text-[11px] font-medium" title={name}>{name}</span>
        {result?.error
          ? <span className="block text-[11px] text-red-700">{result.error}</span>
          : (
            <>
              <span className="block text-[11px] tabular-nums text-foreground/70">{result ? `${w} × ${h} → ${result.w} × ${result.h}` : `${w} × ${h} px`}</span>
              <span className={`block text-[11px] tabular-nums ${result && !result.fits ? "text-red-700" : "text-foreground/70"}`}>
                {formatSize(file.size)}{result && ` → ${formatSize(result.blob.size)}`}{result && !result.fits && ", still too large"}
              </span>
            </>
          )}
      </button>
    </li>
  )
})
