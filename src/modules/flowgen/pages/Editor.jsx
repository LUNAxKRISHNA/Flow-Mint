import { useState, useCallback, useEffect, useMemo, useReducer, useRef } from "react"
import { useNavigate, useLocation, useParams } from "react-router-dom"
import { AlertCircle, ArrowLeft, Save, Play, ChevronDown, PanelRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import Toolbar from "../components/Toolbar"
import Canvas from "../components/Canvas"
import PropertiesPanel from "../components/PropertiesPanel"
import CsvUploadModal from "../components/CsvUploadModal"
import GenerationProgress from "@/shared/export/GenerationProgress"
import ExportCheck from "../components/ExportCheck"
import PreviewBar from "../components/PreviewBar"
import { EXPORT_FORMATS, MAX_ROWS } from "@/shared/export/formats"
import { ExportError } from "@/shared/export/exportPages"
import { runBulkGeneration } from "../lib/BulkEngine"
import { matchHeader } from "@/shared/csv/csv"
import { clampToCanvas, fitToCanvas, stepZoom } from "../lib/geometry"
import { historyReducer, startHistory } from "../lib/history"
import { usePageTitle } from "@/shared/page/usePageTitle"
import { getProject, newId } from "@/shared/storage/projects"
import { useAutosave } from "@/shared/storage/useAutosave"
import { useEditorShortcuts } from "../lib/useEditorShortcuts"

/** Loads the project named in the address, then opens the workspace. */
export default function Editor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const [loaded, setLoaded] = useState(null) // { id, project, error }

  // Set by the upload page when the browser would not store the project
  const unsaved = id === "unsaved" ? location.state : null

  useEffect(() => {
    if (unsaved) return
    let active = true
    getProject(id).then(
      (project) => active && setLoaded({ id, project }),
      (error) => active && setLoaded({ id, error })
    )
    return () => { active = false }
  }, [id, unsaved])

  usePageTitle(unsaved?.project.name ?? (loaded?.id === id ? loaded.project?.name ?? "Project not found" : null))

  if (unsaved) return <Workspace project={unsaved.project} storageError={unsaved.storageError} />
  if (loaded?.id !== id) return <div className="min-h-screen" />
  if (loaded.project) return <Workspace key={id} project={loaded.project} />

  return (
    <div className="min-h-screen system-grid flex items-center justify-center p-6 font-['Space_Grotesk']">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-bold tracking-tight">
          {loaded.error ? "This project could not be opened" : "Project not found"}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-foreground/65">
          {loaded.error?.message ?? "It may have been deleted, or it was made in another browser. Projects stay in the browser where they were created."}
        </p>
        <Button className="mt-6" onClick={() => navigate("/flowgen")}>Go to your projects</Button>
      </div>
    </div>
  )
}

const TYPING_PAUSE = 1000 // ms; edits closer together than this are one undo step

const STATUS_TEXT = { saving: "Saving…", saved: "Saved", error: "Not saved" }

function Workspace({ project, storageError = null }) {
  const navigate = useNavigate()
  const { templateImage, name } = project
  const [isCsvModalOpen, setIsCsvModalOpen] = useState(false)

  // ── Placeholders state ──────────────────────────────────────────────
  const [history, dispatchHistory] = useReducer(historyReducer, project.placeholders, startHistory)
  const placeholders = history.present
  const setPlaceholders = useCallback((update, step) => {
    dispatchHistory({ type: "change", update, time: Date.now(), ...step })
  }, [])
  const handleUndo = useCallback(() => dispatchHistory({ type: "undo" }), [])
  const handleRedo = useCallback(() => dispatchHistory({ type: "redo" }), [])
  const [selectedId, setSelectedId] = useState(null)

  // ── CSV & Mapping state ─────────────────────────────────────────────
  const [csvData, setCsvData] = useState({ headers: [], rows: [], warnings: [], fileName: null })
  const [mappings, setMappings] = useState(project.mappings) // { placeholderId: csvHeaderName }
  const [filenameHeader, setFilenameHeader] = useState(project.filenameHeader)

  const [previewIndex, setPreviewIndex] = useState(null) // CSV row shown on the canvas, or null

  // ── Bulk generation state ────────────────────────────────────────────
  const [exportFormat, setExportFormat] = useState(project.exportFormat) // key of EXPORT_FORMATS
  const [showFormatMenu, setShowFormatMenu] = useState(false)
  const [genProgress, setGenProgress] = useState({ isOpen: false, current: 0, total: 0, isZipping: false, isDone: false, error: null })
  const [isCheckOpen, setIsCheckOpen] = useState(false) // asks before an unfinished export
  const exportAbort = useRef(null) // AbortController of the export in progress

  const canvasSizeRef = useRef({ w: 794, h: 1123 })
  const [fittingZoom, setFittingZoom] = useState(1)
  const [chosenZoom, setChosenZoom] = useState(null) // null follows the window
  const zoom = chosenZoom ?? fittingZoom
  const [showInspector, setShowInspector] = useState(false)

  // ── Saving ───────────────────────────────────────────────────────────
  // CSV rows are left out on purpose: they often hold personal details
  const csvFileName = csvData.fileName ?? project.csvFileName
  const savedData = useMemo(
    () => ({ placeholders, mappings, filenameHeader, exportFormat, csvFileName }),
    [placeholders, mappings, filenameHeader, exportFormat, csvFileName]
  )
  const autosave = useAutosave(project, savedData, !storageError)
  const saveStatus = storageError ? "error" : autosave.status
  const saveError = storageError ? { message: storageError, canRetry: false } : autosave.error

  const handleZoom = (direction) => setChosenZoom((prev) => stepZoom(prev ?? fittingZoom, direction, fittingZoom))

  const selectedPlaceholder = placeholders.find((p) => p.id === selectedId) ?? null

  // Handle CSV data ingestion
  const handleCsvData = useCallback((data) => {
    setCsvData(data)
    setPreviewIndex(null)

    // Keep earlier choices that still exist in this file, and match the rest by name
    const newMappings = {}
    placeholders.forEach(ph => {
      const current = mappings[ph.id]
      const header = data.headers.includes(current) ? current : matchHeader(ph.key, data.headers)
      if (header) newMappings[ph.id] = header
    })
    setMappings(newMappings)
    setFilenameHeader(prev => data.headers.includes(prev) ? prev : null)
  }, [placeholders, mappings])

  const handleUpdateMapping = useCallback((placeholderId, headerName) => {
    setMappings(prev => ({ ...prev, [placeholderId]: headerName }))
  }, [])

  // Add a new placeholder near the center
  const handleAddPlaceholder = useCallback(() => {
    const field = {
      id: newId(),
      key: "New Field",
      x: 100 + Math.random() * 80,
      y: 100 + Math.random() * 80,
      width: 220,
      height: 44,
      fontSize: 20,
      fontFamily: "Inter",
      fontWeight: "Normal",
      fontStyle: "normal",
      align: "left",
      color: "#1e293b",
      shrinkToFit: true,
    }
    setPlaceholders((prev) => [...prev, fitToCanvas(field, canvasSizeRef.current)])
    setSelectedId(field.id)
  }, [setPlaceholders])

  // Copy a field with its column, slightly offset so that both can be seen
  const handleDuplicatePlaceholder = useCallback((id) => {
    const original = placeholders.find((p) => p.id === id)
    if (!original) return
    const position = clampToCanvas({ x: original.x + 16, y: original.y + 16 }, original, canvasSizeRef.current)
    const copy = { ...original, ...position, id: newId() }
    setPlaceholders((prev) => [...prev, copy])
    setMappings((prev) => (prev[id] ? { ...prev, [copy.id]: prev[id] } : prev))
    setSelectedId(copy.id)
  }, [placeholders, setPlaceholders])

  // Move the selected field with the arrow keys
  const handleNudge = useCallback((dx, dy) => {
    setPlaceholders(
      (prev) => prev.map((p) =>
        p.id === selectedId ? { ...p, ...clampToCanvas({ x: p.x + dx, y: p.y + dy }, p, canvasSizeRef.current) } : p
      ),
      { group: `nudge-${selectedId}`, within: TYPING_PAUSE }
    )
  }, [selectedId, setPlaceholders])

  // Update position after drag
  const handlePositionChange = useCallback((id, x, y, gesture) => {
    setPlaceholders(
      (prev) => prev.map((p) => (p.id === id ? { ...p, x, y } : p)),
      { group: gesture }
    )
  }, [setPlaceholders])

  // Update a property (key, fontSize, etc.)
  // When fontSize changes, auto-expand the placeholder height so text fits.
  const handlePropertyChange = useCallback((id, field, value) => {
    setPlaceholders(
      (prev) => prev.map((p) => {
        if (p.id !== id) return p
        const updated = { ...p, [field]: value }
        if (field === "fontSize") {
          const minH = Math.ceil(value * 1.8) + 8  // line-height ≈ 1.8× + padding
          if (updated.height < minH) return fitToCanvas({ ...updated, height: minH }, canvasSizeRef.current)
        }
        return updated
      }),
      { group: `${field}-${id}`, within: TYPING_PAUSE }
    )
  }, [setPlaceholders])

  // Delete selected placeholder
  const handleDeletePlaceholder = useCallback((id) => {
    setPlaceholders((prev) => prev.filter((p) => p.id !== id))
    setSelectedId(null)
    // The focused field or button disappears, so keep the keyboard at the template
    document.getElementById("canvas")?.focus({ preventScroll: true })
  }, [setPlaceholders])

  // Apply resize from corner drag (x, y, width, height all may change)
  const handleResize = useCallback((id, dims, gesture) => {
    setPlaceholders(
      (prev) => prev.map((p) => (p.id === id ? { ...p, ...dims } : p)),
      { group: gesture }
    )
  }, [setPlaceholders])

  // Canvas size tracked by the Canvas component – lifted up so BulkEngine can use it
  const handleCanvasSizeChange = useCallback((size) => {
    canvasSizeRef.current = size
  }, [])

  // ── Bulk generation handler ──────────────────────────────────────────
  const unmappedFields = placeholders.filter((p) => !mappings[p.id])

  const handleGenerate = () => {
    if (!csvData.rows.length || csvData.rows.length > MAX_ROWS) {
      setIsCsvModalOpen(true) // it asks for a file, or explains the limit
    } else if (placeholders.length === 0 || unmappedFields.length > 0) {
      setIsCheckOpen(true)
    } else {
      startExport()
    }
  }

  const startExport = useCallback(async () => {
    setIsCheckOpen(false)
    setGenProgress({ isOpen: true, current: 0, total: csvData.rows.length, isZipping: false, isDone: false, error: null })
    const controller = new AbortController()
    exportAbort.current = controller

    try {
      await runBulkGeneration({
        rows: csvData.rows,
        placeholders,
        mappings,
        templateImage,
        canvasSize: canvasSizeRef.current,
        pageSize: project.pageSize,
        exportFormat,
        filenameHeader: filenameHeader || csvData.headers[0],
        signal: controller.signal,
        onProgress: (current, total) => {
          const isZipping = current === total
          setGenProgress((prev) => ({ ...prev, current, isZipping, isDone: false }))
        },
      })
      setGenProgress((prev) => ({ ...prev, isZipping: false, isDone: true }))
    } catch (err) {
      if (controller.signal.aborted) return
      if (!(err instanceof ExportError)) console.error("Bulk generation failed:", err)
      const error = err instanceof ExportError ? err.message : "Export failed. Your fields and data are still here, so you can try again."
      setGenProgress((prev) => ({ ...prev, isZipping: false, error }))
    }
  }, [csvData, placeholders, mappings, templateImage, project.pageSize, exportFormat, filenameHeader])

  const handleCancelExport = useCallback(() => {
    exportAbort.current?.abort()
    setGenProgress((prev) => ({ ...prev, isOpen: false }))
  }, [])

  // Leaving the editor cancels the export too
  useEffect(() => () => exportAbort.current?.abort(), [])

  useEditorShortcuts({
    isPaused: isCsvModalOpen || isCheckOpen || genProgress.isOpen,
    hasSelection: Boolean(selectedPlaceholder),
    onUndo: handleUndo,
    onRedo: handleRedo,
    onSave: storageError ? null : autosave.saveNow,
    onDuplicate: () => handleDuplicatePlaceholder(selectedId),
    onDelete: () => handleDeletePlaceholder(selectedId),
    onDeselect: () => setSelectedId(null),
    onNudge: handleNudge,
  })

  return (
    <div className="h-dvh w-full flex flex-col bg-background font-['Space_Grotesk'] pt-16">
      {/* Top Header */}
      <header className="h-14 border-b border-border flex items-center justify-between px-4 bg-card/50 z-50 relative">
        <div className="flex items-center gap-2 min-w-0">
          <Button variant="ghost" size="icon" aria-label="Back to projects" onClick={() => navigate("/flowgen")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="h-4 w-px bg-border mx-1 shrink-0" />
          <div className="min-w-0 max-w-[120px] xs:max-w-[160px] md:max-w-[240px]">
            <h1 className="font-medium text-sm leading-tight truncate">{name}</h1>
            <p role="status" className={`text-[11px] leading-tight ${saveStatus === "error" ? "text-red-600" : "text-foreground/65"}`}>
              {STATUS_TEXT[saveStatus]}
            </p>
          </div>
          {placeholders.length > 0 && (
            <span className="hidden sm:inline text-xs font-mono text-foreground/80 bg-primary/10 px-2 py-0.5 rounded-sm border border-primary-ink/30 shrink-0">
              {placeholders.length} field{placeholders.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Mobile inspector toggle */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setShowInspector(prev => !prev)}
            aria-label="Field settings"
          >
            <PanelRight className="h-4 w-4" />
          </Button>

          <Button variant="outline" size="sm" className="hidden sm:flex" disabled={!!storageError} onClick={autosave.saveNow}>
            <Save className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Save</span>
          </Button>
          <Button variant="ghost" size="icon" className="sm:hidden" aria-label="Save" disabled={!!storageError} onClick={autosave.saveNow}>
            <Save className="h-4 w-4" />
          </Button>

          {/* Format toggle + Generate button */}
          <div
            className="flex items-stretch border border-primary-ink/40 rounded-sm"
            onKeyDown={(e) => { if (e.key === "Escape") setShowFormatMenu(false) }}
          >
            {/* Format picker */}
            <div className="relative">
              <button
                onClick={() => setShowFormatMenu((p) => !p)}
                aria-label={`File format: ${EXPORT_FORMATS[exportFormat].label}`}
                aria-expanded={showFormatMenu}
                className="flex items-center gap-1 px-3 h-full font-mono text-[10px] tracking-widest uppercase text-foreground hover:bg-primary/10 transition-colors"
              >
                {EXPORT_FORMATS[exportFormat].short}
                <ChevronDown className="h-3 w-3" />
              </button>
              {showFormatMenu && (
                <>
                  {/* Click-away backdrop */}
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowFormatMenu(false)}
                  />
                  <div
                    className="absolute top-full right-0 mt-1 z-50 font-mono text-[10px] tracking-widest uppercase"
                    style={{ background: "rgba(10,10,10,0.97)", border: "1px solid hsl(var(--primary) / 0.25)", minWidth: 200, boxShadow: "0 8px 32px rgba(0,0,0,0.6)" }}
                  >
                    {Object.entries(EXPORT_FORMATS).map(([fmt, { label, detail }]) => (
                      <button
                        key={fmt}
                        onClick={() => { setExportFormat(fmt); setShowFormatMenu(false) }}
                        className="w-full px-4 py-2.5 text-left hover:bg-primary/10 transition-colors flex items-center gap-2"
                        style={{ color: exportFormat === fmt ? "hsl(var(--primary))" : "rgba(255,255,255,0.7)" }}
                        aria-pressed={exportFormat === fmt}
                      >
                        {exportFormat === fmt && <span className="w-1 h-1 rounded-full bg-primary" />}
                        <span>
                          {label}
                          <span className="block mt-1 font-sans text-[11px] normal-case tracking-normal text-white/60">{detail}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Generate button */}
            <button
              onClick={handleGenerate}
              className="flex items-center gap-2 px-3 sm:px-4 py-1.5 font-mono text-[10px] tracking-widest uppercase font-bold text-black hover:opacity-90 transition-opacity"
              style={{ background: "hsl(var(--primary))" }}
            >
              <Play className="h-3 w-3" />
              <span className="sr-only sm:not-sr-only">Generate {csvData.rows.length > 0 ? `(${csvData.rows.length})` : ""}</span>
            </button>
          </div>
        </div>
      </header>

      {saveError && (
        <div role="alert" className="px-4 py-2 bg-red-500/10 border-b border-red-500/20 flex items-center gap-3 text-red-700 text-xs">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span className="flex-1">Your changes are not being saved. {saveError.message}</span>
          {saveError.canRetry && (
            <Button variant="outline" size="sm" className="h-7 text-xs" onClick={autosave.saveNow}>Try again</Button>
          )}
        </div>
      )}

      {/* Main Workspace */}
      <main className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Left Toolbar — bottom bar on mobile (order-last), left sidebar on desktop */}
        <div className="order-last md:order-first">
          <Toolbar
            onOpenCsvModal={() => setIsCsvModalOpen(true)}
            onAddPlaceholder={handleAddPlaceholder}
            onUndo={handleUndo}
            onRedo={handleRedo}
            canUndo={history.past.length > 0}
            canRedo={history.future.length > 0}
            onZoomIn={() => handleZoom(1)}
            onZoomOut={() => handleZoom(-1)}
            onZoomToFit={() => setChosenZoom(null)}
            isZoomFit={chosenZoom === null}
          />
        </div>

        {/* Center Canvas */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col order-first md:order-none">
          <Canvas
            templateImage={templateImage}
            placeholders={placeholders}
            selectedId={selectedId}
            onSelectId={(id) => { setSelectedId(id); if (id) setShowInspector(true) }}
            onPositionChange={handlePositionChange}
            onResize={handleResize}
            onPropertyChange={handlePropertyChange}
            onCanvasSizeChange={handleCanvasSizeChange}
            onFitZoomChange={setFittingZoom}
            previewRow={previewIndex === null ? null : csvData.rows[previewIndex]}
            mappings={mappings}
            zoom={zoom}
          />
          {csvData.rows.length > 0 && (
            <PreviewBar rowIndex={previewIndex} rowCount={csvData.rows.length} onChange={setPreviewIndex} />
          )}
        </div>

        {/* Right Properties Panel — sidebar on desktop, bottom sheet on mobile */}
        <PropertiesPanel
          placeholder={selectedPlaceholder}
          onPropertyChange={handlePropertyChange}
          onDuplicate={handleDuplicatePlaceholder}
          onDelete={handleDeletePlaceholder}
          isOpen={showInspector}
          onClose={() => setShowInspector(false)}
        />
      </main>

      {/* Modals */}
      <CsvUploadModal 
        isOpen={isCsvModalOpen} 
        onClose={() => setIsCsvModalOpen(false)} 
        placeholders={placeholders}
        csvData={csvData}
        missingFileName={csvData.fileName ? null : csvFileName}
        mappings={mappings}
        filenameHeader={filenameHeader}
        onCsvData={handleCsvData}
        onUpdateMapping={handleUpdateMapping}
        onUpdateFilenameHeader={setFilenameHeader}
      />

      <ExportCheck
        isOpen={isCheckOpen}
        rowCount={csvData.rows.length}
        hasFields={placeholders.length > 0}
        unmappedFields={unmappedFields}
        onClose={() => setIsCheckOpen(false)}
        onAddField={() => { setIsCheckOpen(false); handleAddPlaceholder() }}
        onChooseColumns={() => { setIsCheckOpen(false); setIsCsvModalOpen(true) }}
        onExport={startExport}
      />

      {/* Bulk Generation Progress */}
      <GenerationProgress
        isOpen={genProgress.isOpen}
        current={genProgress.current}
        total={genProgress.total}
        format={exportFormat}
        isZipping={genProgress.isZipping}
        isDone={genProgress.isDone}
        error={genProgress.error}
        onCancel={handleCancelExport}
        onClose={() => setGenProgress((p) => ({ ...p, isOpen: false }))}
      />
    </div>
  )
}
