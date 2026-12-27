import { useState, useCallback, useMemo, useReducer, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { Mail, PanelRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import Toolbar from "../components/Toolbar"
import Canvas from "../components/Canvas"
import PropertiesPanel from "../components/PropertiesPanel"
import CsvUploadModal from "../components/CsvUploadModal"
import ExportCheck from "../components/ExportCheck"
import PreviewBar from "../components/PreviewBar"
import { makeDocuments, runBulkGeneration } from "../lib/BulkEngine"
import { clampToCanvas, fitToCanvas, stepZoom } from "../lib/geometry"
import { matchHeader } from "@/shared/csv/csv"
import { historyReducer, startHistory } from "@/shared/editor/history"
import { useEditorShortcuts } from "@/shared/editor/useEditorShortcuts"
import { useProjectSaving } from "@/shared/editor/useProjectSaving"
import WorkspaceHeader from "@/shared/editor/WorkspaceHeader"
import ExportButton from "@/shared/export/ExportButton"
import { EXPORT_FORMATS, MAX_ROWS } from "@/shared/export/formats"
import GenerationProgress from "@/shared/export/GenerationProgress"
import { useExport } from "@/shared/export/useExport"
import { CAN_EMAIL, handToMail } from "@/shared/mail/handoff"
import OpenProject from "@/shared/projects/OpenProject"
import { newId } from "@/shared/storage/projects"

export default function Editor() {
  return <OpenProject tool="flowgen" Editor={Workspace} />
}

const TYPING_PAUSE = 1000 // ms; edits closer together than this are one undo step

function Workspace({ project, storageError }) {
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
  const { progress, run: runExport, cancel: cancelExport, close: closeExport } = useExport()
  const [checkFor, setCheckFor] = useState(null) // "export" or "email": asks before unfinished files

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
  const saving = useProjectSaving(project, savedData, storageError)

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

  /** Export or email the files, unless something has to be fixed first. */
  const handleFinish = (action) => {
    if (!csvData.rows.length || csvData.rows.length > MAX_ROWS) {
      setIsCsvModalOpen(true) // it asks for a file, or explains the limit
    } else if (placeholders.length === 0 || unmappedFields.length > 0) {
      setCheckFor(action)
    } else {
      finish(action)
    }
  }

  const finish = (action) => {
    setCheckFor(null)
    const fileHeader = filenameHeader || csvData.headers[0]
    runExport(csvData.rows.length, async (control) => {
      const options = {
        rows: csvData.rows,
        placeholders,
        mappings,
        templateImage,
        canvasSize: canvasSizeRef.current,
        pageSize: project.pageSize,
        exportFormat,
        filenameHeader: fileHeader,
        ...control,
      }
      if (action === "export") return runBulkGeneration(options)

      const files = await makeDocuments({ ...options, exportFormat: exportFormat === "png" ? "png" : "pdf" })
      control.signal.throwIfAborted()
      handToMail({ source: { id: project.id, name, path: `/flowgen/${project.id}` }, csv: csvData, files, fileHeader })
      navigate("/flowmail/new")
    })
  }

  useEditorShortcuts({
    isPaused: isCsvModalOpen || checkFor !== null || progress.isOpen,
    hasSelection: Boolean(selectedPlaceholder),
    onUndo: handleUndo,
    onRedo: handleRedo,
    onSave: saving.saveNow,
    onDuplicate: () => handleDuplicatePlaceholder(selectedId),
    onDelete: () => handleDeletePlaceholder(selectedId),
    onDeselect: () => setSelectedId(null),
    onNudge: handleNudge,
  })

  return (
    <div className="h-dvh w-full flex flex-col bg-background pt-16">
      <WorkspaceHeader
        backLabel="Back to projects"
        onBack={() => navigate("/flowgen")}
        name={<h1 className="font-medium text-sm leading-tight truncate">{name}</h1>}
        badge={placeholders.length > 0 && `${placeholders.length} field${placeholders.length !== 1 ? "s" : ""}`}
        saving={saving}
      >
        {/* Mobile inspector toggle */}
        <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setShowInspector((prev) => !prev)} aria-label="Field settings">
          <PanelRight className="h-4 w-4" />
        </Button>
        {CAN_EMAIL && (
          <Button variant="outline" size="sm" aria-label="Email the files" onClick={() => handleFinish("email")}>
            <Mail /> <span className="hidden lg:inline">Email</span>
          </Button>
        )}
        <ExportButton formats={EXPORT_FORMATS} format={exportFormat} onFormat={setExportFormat} onExport={() => handleFinish("export")}>
          Generate {csvData.rows.length > 0 ? `(${csvData.rows.length})` : ""}
        </ExportButton>
      </WorkspaceHeader>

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
        isOpen={checkFor !== null}
        continueLabel={checkFor === "email" ? "Email anyway" : "Export anyway"}
        rowCount={csvData.rows.length}
        hasFields={placeholders.length > 0}
        unmappedFields={unmappedFields}
        onClose={() => setCheckFor(null)}
        onAddField={() => { setCheckFor(null); handleAddPlaceholder() }}
        onChooseColumns={() => { setCheckFor(null); setIsCsvModalOpen(true) }}
        onContinue={() => finish(checkFor)}
      />

      {/* Bulk Generation Progress */}
      <GenerationProgress
        {...progress}
        format={EXPORT_FORMATS[exportFormat]}
        isPdf={exportFormat === "combined-pdf"}
        onCancel={cancelExport}
        onClose={closeExport}
      />
    </div>
  )
}
