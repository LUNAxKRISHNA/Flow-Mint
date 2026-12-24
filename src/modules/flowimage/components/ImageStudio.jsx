import { useCallback, useEffect, useMemo, useState } from "react"
import { Redo2, Undo2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import RowStepper from "@/shared/editor/RowStepper"
import { useEditorShortcuts } from "@/shared/editor/useEditorShortcuts"
import GenerationProgress from "@/shared/export/GenerationProgress"
import { useExport } from "@/shared/export/useExport"
import MarkPanel from "@/shared/watermark/MarkPanel"
import { useMark } from "@/shared/watermark/useMark"
import { canMakeWebp } from "../lib/canvas"
import { exportBatch } from "../lib/exportBatch"
import { nameImages } from "../lib/names"
import { isCropped, moveFocus, planImage } from "../lib/plan"
import { SECTIONS } from "../lib/tasks"
import { outputType, TYPES } from "../lib/types"
import ImagePreview from "./ImagePreview"
import ImagesPanel from "./ImagesPanel"
import { CompressPanel, CropPanel, FormatPanel, RenamePanel, ResizePanel } from "./SettingsPanels"
import StudioLayout from "./StudioLayout"

/**
 * Changes many images at once.
 * @param {Object} props
 * @param {{ image: Object, edit: Object }[]} props.items
 * @param {{ canUndo: boolean, canRedo: boolean, undo: Function, redo: Function }} props.history
 * @param {(id: string, edit: (prev: Object) => Object, group?: string) => void} props.onEdit
 * @param {{ results: Object[] } | null} props.exported - The last export, or null if something has changed since
 */
export default function ImageStudio({ task, items, settings, history, exported, busy, notices, switcher, onSettings, onEdit, onAdd, onRemove, onExported }) {
  const [selectedId, setSelectedId] = useState(null)
  const [side, setSide] = useState(task === "crop" ? "before" : "after")
  const [canWebp, setCanWebp] = useState(true)
  const { progress, run, cancel, close } = useExport()
  const mark = useMark(settings)

  useEffect(() => {
    let active = true
    canMakeWebp().then((can) => { if (active) setCanWebp(can) })
    return () => { active = false }
  }, [])

  const plans = useMemo(() => items.map(({ image, edit }) => planImage(image, edit, settings)), [items, settings])
  const index = Math.max(0, items.findIndex(({ image }) => image.id === selectedId))
  const item = items[index]
  const plan = plans[index]
  const types = items.map(({ image }) => outputType(settings.format, image, canWebp))
  const names = nameImages(items.map(({ image }, i) => ({ name: image.name, extension: types[i] })), settings)

  const select = useCallback((id) => setSelectedId(id), [])
  const turn = (id) => onEdit(id, (edit) => ({ ...edit, turn: (edit.turn + 90) % 360 }))
  const setFocus = (focus) => onEdit(item.image.id, (edit) => ({ ...edit, focus }), "focus")
  const remove = (id) => {
    if (id === item.image.id) setSelectedId((items[index + 1] ?? items[index - 1])?.image.id ?? null)
    onRemove((image) => image.id === id)
  }

  const handleExport = () => run(items.length, async (control) => {
    const { results, note } = await exportBatch({ items, settings, mark, ...control })
    onExported(results)
    return note
  })

  useEditorShortcuts({
    isPaused: progress.isOpen,
    hasSelection: Boolean(item),
    onUndo: history.undo,
    onRedo: history.redo,
    onDelete: () => remove(item.image.id),
    onNudge: (dx, dy) => { // 1% of the image
      if (isCropped(plan)) setFocus(moveFocus(plan, (dx * plan.seen.w) / 100, (dy * plan.seen.h) / 100))
    },
  })

  const sections = {
    crop: <CropPanel settings={settings} canMove={items.length > 0 && plans.some(isCropped)} onChange={onSettings} />,
    resize: <ResizePanel settings={settings} smallCount={plans.filter((one) => one.isSmaller).length} onChange={onSettings} />,
    watermark: <MarkPanel settings={settings} label="On every image" onChange={onSettings} />,
    convert: <FormatPanel settings={settings} canWebp={canWebp} hasAlpha={items.some(({ image }, i) => image.hasAlpha && types[i] === "jpg")} onChange={onSettings} />,
    compress: <CompressPanel settings={settings} hasPng={types.includes("png")} onChange={onSettings} />,
    rename: <RenamePanel settings={settings} example={names[index]} onChange={onSettings} />,
  }
  const order = [task, ...SECTIONS.filter((id) => id !== task)] // the one that was chosen goes first
  const kinds = [...new Set(types)]

  return (
    <>
      <StudioLayout
        title="Change images"
        listName="Images"
        exportLabel={items.length > 0 && `${items.length} image${items.length === 1 ? "" : "s"}`}
        canExport={items.length > 0 && !busy}
        onExport={handleExport}
        buttons={(
          <>
            <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Undo" disabled={!history.canUndo} onClick={history.undo}><Undo2 /></Button>
            <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Redo" disabled={!history.canRedo} onClick={history.redo}><Redo2 /></Button>
          </>
        )}
        list={(
          <ImagesPanel
            items={items}
            results={exported}
            selectedId={item?.image.id}
            busy={busy}
            notices={notices}
            onAdd={onAdd}
            onSelect={select}
            onTurn={turn}
            onRemove={remove}
            onRemoveAll={() => onRemove(() => true)}
          />
        )}
        preview={(
          <ImagePreview item={item} plan={plan} settings={settings} mark={mark} side={side} onSide={setSide} onFocus={setFocus}>
            {items.length > 1 && <span className="flex items-center"><RowStepper noun="image" rowIndex={index} rowCount={items.length} onChange={(i) => setSelectedId(items[i].image.id)} /></span>}
          </ImagePreview>
        )}
        settings={(
          <>
            {switcher}
            {order.map((id) => <div key={id} className="border-b border-foreground/15">{sections[id]}</div>)}
            <p className="p-4 text-xs leading-relaxed text-foreground/70">Hidden details, such as the place a photo was taken, are always removed.</p>
          </>
        )}
      />
      <GenerationProgress {...progress} format={{ short: kinds.length === 1 ? TYPES[kinds[0]].label : "Mixed" }} isPdf={false} result={items.length === 1 ? "image" : undefined} onCancel={cancel} onClose={close} />
    </>
  )
}
