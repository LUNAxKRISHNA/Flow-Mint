import { useState } from "react"
import { AlertCircle, CheckCircle2, ChevronRight, FileSpreadsheet, TriangleAlert } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MAX_ROWS } from "@/shared/export/formats"
import { parseCsv, CsvError } from "@/shared/csv/csv"
import FileDrop from "@/shared/files/FileDrop"

const TAB_CLASS = "data-[state=active]:bg-transparent data-[state=active]:shadow-none border-b-2 border-transparent data-[state=active]:border-primary-ink rounded-none px-1 pb-2.5 pt-2 text-sm"
const SELECT_CLASS = "h-9 w-full min-w-0 rounded-sm border border-foreground/30 bg-card px-2 text-sm text-foreground"

const rowCount = (count) => `${count} ${count === 1 ? "row" : "rows"}`

/** Reads a CSV file, then lets the user choose the column for each field. */
export default function CsvUploadModal({
  isOpen,
  onClose,
  placeholders,
  csvData,
  missingFileName,
  mappings,
  filenameHeader,
  onCsvData,
  onUpdateMapping,
  onUpdateFilenameHeader,
}) {
  const [activeTab, setActiveTab] = useState("file")
  const [isReading, setIsReading] = useState(false)
  const [error, setError] = useState(null)

  const handleFile = async (file) => {
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("This is not a CSV file. In Excel or Google Sheets, save or download it as CSV first.")
      return
    }

    setIsReading(true)
    setError(null)
    try {
      const data = await parseCsv(file)
      onCsvData({ ...data, fileName: file.name })
      if (data.rows.length <= MAX_ROWS) setActiveTab("columns")
    } catch (err) {
      if (!(err instanceof CsvError)) console.error("Could not read CSV:", err)
      setError(err instanceof CsvError ? err.message : "This file could not be read. Try again.")
    } finally {
      setIsReading(false)
    }
  }

  const tooManyRows = csvData.rows.length > MAX_ROWS
    ? `This file has ${csvData.rows.length} rows. The limit is ${MAX_ROWS}, so split it into smaller files.`
    : null
  const problem = activeTab === "file" ? error ?? tooManyRows : null
  const isReady = Boolean(csvData.fileName) && !tooManyRows

  const mappedCount = placeholders.filter((ph) => mappings[ph.id]).length

  // Next time, start with the columns if there is a file
  const handleClose = () => {
    setError(null)
    setActiveTab(isReady ? "columns" : "file")
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="w-full sm:max-w-[640px] max-h-[90dvh] overflow-y-auto overflow-x-hidden p-0 gap-0 bg-card border-border/40 font-['Space_Grotesk']">
        <DialogHeader className="px-6 pt-6 pb-4 text-left">
          <DialogTitle className="text-xl">Add your data</DialogTitle>
          <DialogDescription className="text-foreground/70">
            Choose a CSV file, then pick the column that fills each field.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full min-w-0">
          <div className="px-6 border-b border-foreground/15">
            <TabsList className="bg-transparent h-auto p-0 gap-6 text-foreground/70">
              <TabsTrigger value="file" className={TAB_CLASS}>1. File</TabsTrigger>
              <TabsTrigger value="columns" disabled={!isReady} className={TAB_CLASS}>2. Columns</TabsTrigger>
            </TabsList>
          </div>

          <div className="p-4 sm:p-6">
            {problem && (
              <div role="alert" className="mb-5 p-3 bg-red-500/10 border border-red-500/20 rounded-sm flex items-center gap-3 text-red-700 text-sm">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {problem}
              </div>
            )}

            <TabsContent value="file" className="m-0 flex flex-col gap-5">
              {missingFileName && (
                <Warning>
                  <p>CSV files are not saved with projects. Add <strong>{missingFileName}</strong> again to continue. Your column choices are kept.</p>
                </Warning>
              )}

              <FileDrop
                accept=".csv"
                title="Drop your CSV file here, or click to browse"
                hint={`The first row needs to hold the column names, with up to ${MAX_ROWS} rows below it.`}
                busy={isReading ? "Reading the file" : null}
                onFile={handleFile}
              />

              {isReady && (
                <div className="flex items-center gap-4 p-4 border border-foreground/20 rounded-sm">
                  <FileSpreadsheet className="h-5 w-5 shrink-0 text-foreground/65" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold truncate">{csvData.fileName}</p>
                    <p className="text-xs text-foreground/70">{rowCount(csvData.rows.length)}, {csvData.headers.length} {csvData.headers.length === 1 ? "column" : "columns"}</p>
                  </div>
                  <CheckCircle2 aria-label="File added" className="h-5 w-5 shrink-0 text-primary-ink" />
                </div>
              )}
            </TabsContent>

            <TabsContent value="columns" className="m-0 space-y-5">
              {csvData.warnings.length > 0 && (
                <Warning>
                  <ul className="space-y-1">
                    {csvData.warnings.map((warning) => <li key={warning}>{warning}</li>)}
                  </ul>
                </Warning>
              )}

              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
                <h3 className="font-bold">Columns for your fields</h3>
                <p role="status" className="text-foreground/70">
                  {mappedCount} of {placeholders.length} chosen · {rowCount(csvData.rows.length)}
                </p>
              </div>

              <div className="border border-foreground/15 rounded-sm divide-y divide-foreground/10 max-h-[260px] overflow-auto">
                {placeholders.length === 0 ? (
                  <p className="p-8 text-center text-sm leading-relaxed text-foreground/70">
                    There are no fields yet. Close this window and add a text field, then come back to choose its column.
                  </p>
                ) : (
                  placeholders.map((ph) => (
                    <MappingRow
                      key={ph.id}
                      placeholder={ph}
                      headers={csvData.headers}
                      mapping={mappings[ph.id]}
                      rows={csvData.rows}
                      onUpdate={(header) => onUpdateMapping(ph.id, header)}
                    />
                  ))
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-2 sm:gap-4 sm:items-center">
                <label htmlFor="filename-column" className="text-sm">
                  <span className="font-bold">Name files by</span>
                  <span className="block text-xs text-foreground/70">Repeated names are numbered</span>
                </label>
                <select
                  id="filename-column"
                  value={filenameHeader || ""}
                  onChange={(e) => onUpdateFilenameHeader(e.target.value)}
                  className={SELECT_CLASS}
                >
                  <option value="">First column ({csvData.headers[0]})</option>
                  {csvData.headers.map((header) => <option key={header} value={header}>{header}</option>)}
                </select>
              </div>
            </TabsContent>
          </div>
        </Tabs>

        <DialogFooter className="px-6 py-4 border-t border-foreground/15 gap-2 sm:justify-between sm:space-x-0">
          {activeTab === "file" ? (
            <>
              <Button variant="ghost" onClick={handleClose}>Cancel</Button>
              <Button disabled={!isReady || isReading} onClick={() => setActiveTab("columns")}>
                Choose columns <ChevronRight />
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" onClick={() => setActiveTab("file")}>Use another file</Button>
              <Button onClick={handleClose}>Done</Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Warning({ children }) {
  return (
    <div role="status" className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-sm flex gap-3 text-sm text-foreground/80">
      <TriangleAlert className="h-4 w-4 mt-0.5 shrink-0 text-amber-600" />
      {children}
    </div>
  )
}

function MappingRow({ placeholder, headers, mapping, rows, onUpdate }) {
  const sampleValue = rows.find((row) => row[mapping])?.[mapping]
  const emptyCount = mapping ? rows.filter((row) => !row[mapping]).length : 0

  return (
    <div className="grid grid-cols-2 gap-3 p-3 items-center">
      <label htmlFor={`column-${placeholder.id}`} className="font-mono text-xs font-bold break-words min-w-0">{`{{${placeholder.key}}}`}</label>
      <div className="flex flex-col gap-1 min-w-0">
        <select
          id={`column-${placeholder.id}`}
          value={mapping || ""}
          onChange={(e) => onUpdate(e.target.value)}
          className={SELECT_CLASS}
        >
          <option value="">Choose a column</option>
          {headers.map((header) => <option key={header} value={header}>{header}</option>)}
        </select>
        {sampleValue && (
          <p className="text-xs text-foreground/70 truncate">
            Example: <span className="text-foreground">{sampleValue}</span>
          </p>
        )}
        {emptyCount > 0 && (
          <p className="text-xs text-amber-800">Empty in {emptyCount} of {rows.length} rows</p>
        )}
      </div>
    </div>
  )
}
