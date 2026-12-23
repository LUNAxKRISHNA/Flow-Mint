import { useState, useRef } from "react"
import { UploadCloud, FileSpreadsheet, CheckCircle2, ChevronRight, AlertCircle, TriangleAlert } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MAX_ROWS } from "@/shared/export/formats"
import { parseCsv, CsvError } from "@/shared/csv/csv"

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
  onUpdateFilenameHeader
}) {
  const [activeTab, setActiveTab] = useState("upload")
  const [isParsing, setIsParsing] = useState(false)
  const [error, setError] = useState(null)
  const fileInputRef = useRef(null)

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = "" // lets the same file be picked again after fixing it
    if (!file) return

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setError("This is not a CSV file. In Excel or Google Sheets, save or download it as CSV first.")
      return
    }

    setIsParsing(true)
    setError(null)

    try {
      const data = await parseCsv(file)
      onCsvData({
        ...data,
        fileName: file.name,
        size: (file.size / 1024).toFixed(1) + " KB"
      })

      if (data.rows.length > MAX_ROWS) {
        setIsParsing(false)
        return
      }

      setTimeout(() => {
        setIsParsing(false)
        setActiveTab("map")
      }, 800)
    } catch (err) {
      if (!(err instanceof CsvError)) console.error("Could not read CSV:", err)
      setError(err instanceof CsvError ? err.message : "This file could not be read. Try again.")
      setIsParsing(false)
    }
  }

  const tooManyRows = csvData.rows.length > MAX_ROWS
    ? `This file has ${csvData.rows.length} rows. The limit is ${MAX_ROWS}, so split it into smaller files.`
    : null
  const problem = error ?? tooManyRows

  const mappedCount = placeholders.filter(ph => mappings[ph.id]).length

  // Next time, start with the columns if there is a file
  const handleClose = () => {
    if (csvData.fileName && !tooManyRows) setActiveTab("map")
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="w-full sm:max-w-[640px] max-h-[90dvh] overflow-y-auto p-0 overflow-x-hidden bg-card border-border/40 font-['Space_Grotesk']">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border bg-muted/30 relative">
          <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
          <DialogTitle className="text-xl flex items-center gap-2">
            <span className="font-mono text-xs text-primary/40">[DATA_SOURCE_INGESTION]</span>
          </DialogTitle>
          <DialogDescription className="text-foreground/50">
            Link your spreadsheet columns to document variables.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="px-6 border-b border-border bg-muted/10 pt-2">
            <TabsList className="bg-transparent h-auto p-0 space-x-4 sm:space-x-8">
              <TabsTrigger 
                value="upload" 
                className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 pb-3 pt-2 text-xs font-mono tracking-widest uppercase"
              >
                01. Ingestion
              </TabsTrigger>
              <TabsTrigger 
                value="map" 
                disabled={!csvData.fileName}
                className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none px-0 pb-3 pt-2 text-xs font-mono tracking-widest uppercase disabled:opacity-30"
              >
                02. Architecture
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="p-4 sm:p-6">
            {problem && (
              <div role="alert" className="mb-6 p-3 bg-red-500/10 border border-red-500/20 rounded flex items-center gap-3 text-red-600 text-xs">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {problem}
              </div>
            )}

            <TabsContent value="upload" className="m-0 focus-visible:outline-none flex flex-col gap-6">
              {missingFileName && (
                <div role="status" className="p-3 bg-amber-500/10 border border-amber-500/30 rounded flex gap-3 text-xs text-foreground/80">
                  <TriangleAlert className="h-4 w-4 shrink-0 text-amber-600" />
                  <p>CSV files are not saved with projects. Add <strong>{missingFileName}</strong> again to continue. Your column choices are kept.</p>
                </div>
              )}

              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-border/20 rounded-lg p-6 sm:p-10 flex flex-col items-center justify-center text-center bg-muted/5 hover:bg-primary/5 hover:border-primary/30 transition-all cursor-pointer group"
              >
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <UploadCloud className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-lg font-bold mb-1 tracking-tight">
                  {isParsing ? "PARSING_DATA_STREAM..." : "SELECT CSV MODULE"}
                </h3>
                <p className="text-xs text-foreground/40 max-w-xs mb-6 font-mono uppercase tracking-wider">
                  {isParsing ? "Analyzing headers & integrity" : "Ensure Row 0 contains variable headers"}
                </p>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept=".csv" 
                  onChange={handleFileUpload} 
                />
                {!isParsing && <Button variant="secondary" className="font-mono text-[10px] tracking-widest uppercase">Browse Filesystem</Button>}
              </div>

              {csvData.fileName && !isParsing && (
                <div className="flex items-center justify-between p-4 border border-primary/20 rounded bg-primary/5 animate-fade-up">
                  <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded bg-primary/10 flex items-center justify-center">
                      <FileSpreadsheet className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold tracking-tight">{csvData.fileName}</h4>
                      <p className="text-[10px] font-mono text-primary/60 uppercase tracking-widest">{csvData.rows.length} records detected • {csvData.size}</p>
                    </div>
                  </div>
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                </div>
              )}
            </TabsContent>

            <TabsContent value="map" className="m-0 focus-visible:outline-none space-y-6">
              {csvData.warnings.length > 0 && (
                <div role="status" className="p-3 bg-amber-500/10 border border-amber-500/30 rounded flex gap-3 text-xs text-foreground/80">
                  <TriangleAlert className="h-4 w-4 shrink-0 text-amber-600" />
                  <ul className="space-y-1">
                    {csvData.warnings.map(warning => <li key={warning}>{warning}</li>)}
                  </ul>
                </div>
              )}

              <div className="flex justify-between items-center">
                <span className="font-mono text-[10px] tracking-[0.2em] text-foreground/60 uppercase font-semibold">Pipeline Mapping</span>
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  <span className="font-mono text-[10px] tracking-[0.2em] text-primary uppercase font-semibold">
                    {mappedCount} / {placeholders.length} Synchronized
                  </span>
                </div>
              </div>

              {/* Filename Source Selection */}
              <div className="p-4 border border-primary/20 rounded bg-primary/5 flex items-center justify-between gap-4 animate-fade-up">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded bg-primary/10 flex items-center justify-center">
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <h4 className="text-[11px] font-bold tracking-tight uppercase">Filename Source</h4>
                    <p className="text-[9px] font-mono text-primary/60 uppercase tracking-widest">Identify records by this field</p>
                  </div>
                </div>
                <select 
                  value={filenameHeader || ""}
                  onChange={(e) => onUpdateFilenameHeader(e.target.value)}
                  className="h-8 min-w-[160px] rounded border border-primary/30 bg-card px-2 text-[10px] font-mono tracking-tight focus:outline-none focus:ring-1 focus:ring-primary/40 text-foreground"
                >
                  <option value="">-- AUTO-INDEX --</option>
                  {csvData.headers.map(header => (
                    <option key={header} value={header}>{header}</option>
                  ))}
                </select>
              </div>
              
              <div className="border border-border/20 rounded overflow-hidden bg-muted/5 shadow-sm">
                <div className="grid grid-cols-2 p-3 bg-muted/50 border-b border-border/20 font-mono text-[10px] text-foreground/60 uppercase tracking-[0.15em] font-bold">
                  <div>Placeholder Target</div>
                  <div className="hidden sm:block">CSV Source Origin</div>
                </div>
                
                <div className="divide-y divide-border/10 max-h-[200px] overflow-auto custom-scrollbar bg-card">
                  {placeholders.length === 0 ? (
                    <div className="p-10 text-center text-xs text-foreground/40 font-mono">
                      No placeholders detected in workspace.<br/>Add a text field first.
                    </div>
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
              </div>

              {/* Technical Summary Panel */}
              <div className="grid grid-cols-1 xs:grid-cols-3 gap-3">
                <div className="xs:col-span-2 border border-border/20 p-4 rounded bg-muted/10 relative overflow-hidden group">
                   <div className="absolute top-0 right-0 p-2 opacity-10">
                      <FileSpreadsheet className="h-12 w-12" />
                   </div>
                   <p className="font-mono text-[10px] text-foreground/50 uppercase tracking-widest mb-3 font-bold">Data Integrity Analysis</p>
                   <div className="space-y-2">
                      <div className="flex justify-between text-[11px]">
                         <span className="text-foreground/70 font-medium">Active Records</span>
                         <span className="font-mono text-primary font-bold">{csvData.rows.length}</span>
                      </div>
                      <div className="flex justify-between text-[11px]">
                         <span className="text-foreground/70 font-medium">Est. Process Time</span>
                         <span className="font-mono text-primary font-bold">{(csvData.rows.length * 0.05).toFixed(1)}s</span>
                      </div>
                      <div className="flex justify-between text-[11px]">
                         <span className="text-foreground/70 font-medium">Mapping Health</span>
                         <span className="font-mono text-primary font-bold">{Math.round((mappedCount / (placeholders.length || 1)) * 100)}%</span>
                      </div>
                   </div>
                </div>
                <div className="border border-border/20 p-4 rounded bg-primary/5 flex flex-col justify-between">
                   <p className="font-mono text-[10px] text-primary/80 uppercase tracking-widest font-bold">Status</p>
                   <div>
                      <p className="text-2xl font-bold tracking-tight text-primary">
                        {mappedCount === placeholders.length && placeholders.length > 0 ? "READY" : "WAITING"}
                      </p>
                      <p className="font-mono text-[9px] text-primary/60 uppercase font-semibold">System Lock</p>
                   </div>
                </div>
              </div>
            </TabsContent>
          </div>
        </Tabs>

        <DialogFooter className="px-6 py-4 border-t border-border/20 bg-muted/20 flex items-center justify-between sm:justify-between">
          <Button variant="ghost" className="font-mono text-[11px] tracking-widest uppercase opacity-70 hover:opacity-100" onClick={handleClose}>Abort</Button>
          {activeTab === "upload" ? (
            <Button 
              disabled={!csvData.fileName || isParsing}
              onClick={() => setActiveTab("map")}
              className="font-mono text-[11px] tracking-widest uppercase"
            >
              Initialize Architect
              <ChevronRight className="h-3 w-3 ml-2" />
            </Button>
          ) : (
            <Button onClick={handleClose} className="font-mono text-[11px] tracking-widest uppercase bg-primary text-black hover:bg-primary/90 font-bold">
              Commit Pipeline
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function MappingRow({ placeholder, headers, mapping, rows, onUpdate }) {
  const sampleValue = rows.find(row => row[mapping])?.[mapping]
  const emptyCount = mapping ? rows.filter(row => !row[mapping]).length : 0

  return (
    <div className="grid grid-cols-2 p-3 items-center hover:bg-primary/5 transition-colors group">
      <div className="flex flex-col">
        <span className="font-mono text-[11px] text-primary font-bold">{`{{${placeholder.key}}}`}</span>
      </div>
      <div className="flex flex-col gap-1">
        <select 
          value={mapping || ""}
          onChange={(e) => onUpdate(e.target.value)}
          className="flex h-9 w-full rounded border border-border/30 bg-card px-2 py-1 text-xs font-mono tracking-tight focus:outline-none focus:ring-1 focus:ring-primary/40 text-foreground"
        >
          <option value="">-- SELECT SOURCE --</option>
          {headers.map(header => (
            <option key={header} value={header}>{header}</option>
          ))}
        </select>
        {mapping && (
          <p className="text-[10px] font-mono text-foreground/60 truncate pl-1 font-medium">
            SAMPLE: <span className="text-foreground/80 font-bold">{sampleValue || "NULL"}</span>
          </p>
        )}
        {emptyCount > 0 && (
          <p className="text-[11px] text-amber-700 pl-1">
            Empty in {emptyCount} of {rows.length} rows
          </p>
        )}
      </div>
    </div>
  )
}
