import { useCallback, useEffect, useMemo, useReducer, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Redo2, Undo2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { historyReducer, startHistory } from "@/shared/editor/history"
import RowStepper from "@/shared/editor/RowStepper"
import { useEditorShortcuts } from "@/shared/editor/useEditorShortcuts"
import { useProjectSaving } from "@/shared/editor/useProjectSaving"
import WorkspaceHeader from "@/shared/editor/WorkspaceHeader"
import ExportButton from "@/shared/export/ExportButton"
import GenerationProgress from "@/shared/export/GenerationProgress"
import { useExport } from "@/shared/export/useExport"
import { usePageTitle } from "@/shared/page/usePageTitle"
import OpenProject from "@/shared/projects/OpenProject"
import { ContentError } from "@/shared/qr/code"
import { checkDesign } from "@/shared/qr/design"
import { drawCode } from "@/shared/qr/drawing"
import { loadCaptionFont, outlineText } from "@/shared/qr/outlineText"
import CodePreview from "../components/CodePreview"
import ContentPanel from "../components/ContentPanel"
import CsvPanel from "../components/CsvPanel"
import StylePanel from "../components/StylePanel"
import { Choice } from "@/shared/editor/controls"
import { MISSING, buildText, upgradeContent } from "../lib/content"
import { FORMATS, exportOne, exportRows } from "../lib/exportCodes"
import { makeThumbnail } from "../lib/project"
import { checkRows, chooseColumns } from "../lib/rows"

export default function Designer() {
  return <OpenProject tool="flowcode" Editor={Workspace} />
}

const TYPING_PAUSE = 1000 // ms; changes to one setting closer together than this are one undo step
const NO_ROWS = { ready: [], empty: [], tooLong: [] }

function Workspace({ project, storageError }) {
  const navigate = useNavigate()
  const [name, setName] = useState(project.name)
  const [mode, setMode] = useState(project.mode)
  const [history, dispatch] = useReducer(historyReducer, { content: upgradeContent(project.content), design: project.design }, startHistory)
  const { content, design } = history.present
  const [columns, setColumns] = useState(project.columns)
  const [csv, setCsv] = useState(null)
  const [rowIndex, setRowIndex] = useState(0) // among the rows that can become a code
  const [format, setFormat] = useState(project.exportFormat)
  const [panel, setPanel] = useState("content") // on small screens, where one panel fits
  const [exportError, setExportError] = useState(null)
  const { progress, run, cancel, close } = useExport()
  usePageTitle(name || "QR code")

  const change = useCallback((update, group) => {
    dispatch({ type: "change", update, group, within: TYPING_PAUSE, time: Date.now() })
  }, [])
  const changeContent = useCallback((update, group = null) => {
    change((prev) => ({ ...prev, content: update(prev.content) }), group)
  }, [change])
  const changeDesign = useCallback((changes) => {
    change((prev) => ({ ...prev, design: { ...prev.design, ...changes } }), Object.keys(changes).join())
  }, [change])
  const undo = () => dispatch({ type: "undo" })
  const redo = () => dispatch({ type: "redo" })

  // ── Saving ───────────────────────────────────────────────────────────
  // CSV rows are left out on purpose: they often hold personal details
  const csvFileName = csv?.fileName ?? project.csvFileName
  const thumbnail = useMemo(() => makeThumbnail(content, design), [content, design])
  const savedData = useMemo(
    () => ({ name: name.trim() || "QR code", mode, content, design, columns, csvFileName, exportFormat: format, thumbnail }),
    [name, mode, content, design, columns, csvFileName, format, thumbnail]
  )
  const saving = useProjectSaving(project, savedData, storageError)

  // ── What to draw ─────────────────────────────────────────────────────
  const isBulk = mode === "csv"
  const checked = useMemo(() => (csv ? checkRows(csv.rows, columns.content, design.level) : NO_ROWS), [csv, columns.content, design.level])
  const shownIndex = Math.min(rowIndex, Math.max(0, checked.ready.length - 1))
  const row = isBulk ? csv?.rows[checked.ready[shownIndex]] : null
  const captionColumn = isBulk && csv ? columns.caption : null

  const text = isBulk ? row?.[columns.content] ?? "" : buildText(content)
  const caption = captionColumn ? row?.[captionColumn] ?? "" : design.caption
  const hasCaption = Boolean(captionColumn || design.caption)

  const [fontVersion, setFontVersion] = useState(0) // redraws the caption once its font is there
  useEffect(() => {
    if (!caption) return
    let active = true
    loadCaptionFont(design.captionFont, caption).then(() => { if (active) setFontVersion((version) => version + 1) })
    return () => { active = false }
  }, [caption, design.captionFont])

  const { drawing, error } = useMemo(() => {
    if (!text) return { drawing: null, error: null }
    try {
      return { drawing: drawCode(text, design, { caption, hasCaption, outlineText, fontVersion }), error: null }
    } catch (err) {
      if (!(err instanceof ContentError)) throw err
      return { drawing: null, error: err.message }
    }
  }, [text, design, caption, hasCaption, fontVersion])

  const warnings = drawing ? checkDesign(design, drawing.size) : []
  const message = error
    ?? (!isBulk ? MISSING[content.type] : !csv ? "Add a CSV file to see its codes." : "No row has content for a code. Choose another column.")

  // ── Export ───────────────────────────────────────────────────────────
  const formats = FORMATS[mode]
  const shownFormat = formats[format] ? format : "pdf" // a single code has no combined PDF

  const handleExport = async () => {
    setExportError(null)
    if (!drawing) {
      setPanel("content") // it says what is missing
      return
    }
    if (isBulk) {
      const rows = checked.ready.map((i) => csv.rows[i])
      run(rows.length, (control) => exportRows({ rows, columns, design, format: shownFormat, ...control }))
      return
    }
    try {
      await exportOne({ text, design, format: shownFormat, name: savedData.name })
    } catch (err) {
      console.error("Export failed:", err)
      setExportError("The file could not be made. Try again, or choose a smaller width.")
    }
  }

  const handleCsv = (data) => {
    setCsv(data)
    setColumns((prev) => chooseColumns(prev, data.headers))
    setRowIndex(0)
  }

  useEditorShortcuts({ isPaused: progress.isOpen, hasSelection: false, onUndo: undo, onRedo: redo, onSave: saving.saveNow })

  const undoButtons = (
    <>
      <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Undo" disabled={!history.past.length} onClick={undo}><Undo2 /></Button>
      <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Redo" disabled={!history.future.length} onClick={redo}><Redo2 /></Button>
    </>
  )
  const panelClass = (id) => `${panel === id ? "block" : "hidden"} lg:block min-h-0 overflow-y-auto bg-background`

  return (
    <div className="h-dvh w-full flex flex-col bg-background pt-16">
      <WorkspaceHeader
        backLabel="Back to designs"
        onBack={() => navigate("/flowcode")}
        name={
          <input
            aria-label="Name of this design"
            value={name}
            maxLength={100}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => setName(savedData.name)}
            className="block w-full truncate rounded-sm bg-transparent text-sm font-medium leading-tight hover:bg-foreground/5"
          />
        }
        saving={saving}
      >
        <div className="flex max-xs:hidden">{undoButtons}</div>
        <ExportButton formats={formats} format={shownFormat} onFormat={setFormat} onExport={handleExport}>
          Export {isBulk && checked.ready.length > 0 ? `(${checked.ready.length})` : ""}
        </ExportButton>
      </WorkspaceHeader>
      {exportError && <p role="alert" className="border-b border-red-500/20 bg-red-500/10 px-4 py-2 text-xs text-red-700">{exportError}</p>}

      <main className="grid min-h-0 flex-1 grid-rows-[42dvh_auto_minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_320px] md:grid-rows-[auto_minmax(0,1fr)] lg:grid-cols-[320px_minmax(0,1fr)_320px] lg:grid-rows-1">
        <section aria-label="Preview" className="min-h-0 bg-muted system-grid md:row-span-2 lg:order-2 lg:row-span-1">
          <CodePreview drawing={drawing} message={message} warnings={warnings}>
            {isBulk && checked.ready.length > 0 && <RowStepper rowIndex={shownIndex} rowCount={checked.ready.length} onChange={setRowIndex} />}
          </CodePreview>
        </section>

        <div role="group" aria-label="Settings to show" className="flex border-y border-foreground/20 bg-card md:border-l md:border-t-0 lg:hidden">
          {[["content", isBulk ? "Data" : "Content"], ["style", "Style"]].map(([id, label]) => (
            <button key={id} type="button" aria-pressed={panel === id} onClick={() => setPanel(id)} className="h-11 flex-1 border-b-2 border-transparent text-sm aria-pressed:border-foreground aria-pressed:font-bold">
              {label}
            </button>
          ))}
          <div className="flex items-center border-l border-foreground/20 px-1 xs:hidden">{undoButtons}</div>
        </div>

        <aside aria-label={isBulk ? "Data" : "Content"} className={`${panelClass("content")} md:border-l lg:order-1 lg:border-l-0 lg:border-r border-foreground/20`}>
          <div className="border-b border-foreground/15 p-4">
            <Choice label="Make" options={{ one: "One code", csv: "From a CSV" }} value={mode} onChange={setMode} />
          </div>
          {isBulk ? (
            <CsvPanel
              csv={csv}
              missingFileName={csvFileName}
              columns={columns}
              checked={checked}
              onCsv={handleCsv}
              onColumn={(key, column) => setColumns((prev) => ({ ...prev, [key]: column }))}
            />
          ) : (
            <ContentPanel content={content} error={error} onChange={changeContent} />
          )}
        </aside>

        <aside aria-label="Style" className={`${panelClass("style")} md:border-l lg:order-3 border-foreground/20`}>
          <StylePanel design={design} captionColumn={captionColumn} onChange={changeDesign} />
        </aside>
      </main>

      <GenerationProgress {...progress} format={formats[shownFormat]} isPdf={shownFormat === "combined-pdf"} onCancel={cancel} onClose={close} />
    </div>
  )
}
