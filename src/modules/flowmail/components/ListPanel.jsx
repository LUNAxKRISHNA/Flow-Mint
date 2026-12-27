import { useState } from "react"
import { Link } from "react-router-dom"
import { FileSpreadsheet } from "lucide-react"
import { openCsv, rowLimitError } from "@/shared/csv/csv"
import { Group } from "@/shared/editor/controls"
import { MAX_ROWS } from "@/shared/export/formats"
import FileDrop from "@/shared/files/FileDrop"
import ErrorNote from "@/shared/page/ErrorNote"
import WarningNote from "@/shared/page/WarningNote"
import ColumnSelect from "./ColumnSelect"

/** Chooses the CSV file, and its column with the email addresses. */
export default function ListPanel({ csv, missingFileName, source, isLinked, settings, onCsv, onSettings }) {
  const [isReading, setIsReading] = useState(false)
  const [error, setError] = useState(null)

  const handleFile = async (file) => {
    setIsReading(true)
    const result = await openCsv(file)
    setIsReading(false)
    const problem = result.error ?? rowLimitError(result.data.rows, MAX_ROWS)
    setError(problem)
    if (!problem) onCsv(result.data)
  }

  return (
    <Group title="1. Your list">
      {error && <ErrorNote>{error}</ErrorNote>}
      {!csv && source && (
        <WarningNote>
          The list and files are not saved here. Open <Link to={source.path} className="font-bold underline">{source.name}</Link> and click <strong>Email</strong> again to continue. FlowMail remembers who got an email.
        </WarningNote>
      )}
      {!csv && !source && missingFileName && (
        <WarningNote>Lists and files are not saved with mailings. Add <strong className="break-all">{missingFileName}</strong> and the files again to continue. FlowMail remembers who got an email.</WarningNote>
      )}
      {csv && (
        <div className="flex items-center gap-3 rounded-sm border border-foreground/20 bg-card p-3">
          <FileSpreadsheet className="h-5 w-5 shrink-0 text-foreground/65" />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{csv.fileName}</p>
            <p className="text-xs text-foreground/70">
              {csv.rows.length} {csv.rows.length === 1 ? "row" : "rows"}{isLinked && `, from ${source?.name ?? "FlowGen"}`}
            </p>
          </div>
        </div>
      )}
      <FileDrop
        className="p-4 sm:p-5"
        accept=".csv"
        title={csv ? "Use another list" : "Drop your CSV here, or click to browse"}
        hint={csv ? "Drop it here, or click to browse" : `Column names in the first row, one of them for email addresses, and up to ${MAX_ROWS} rows below`}
        busy={isReading ? "Reading the file" : null}
        onFile={handleFile}
      />
      {csv?.warnings.length > 0 && <WarningNote><ul className="space-y-1">{csv.warnings.map((text) => <li key={text}>{text}</li>)}</ul></WarningNote>}
      {csv && <ColumnSelect label="Column with the email addresses" headers={csv.headers} value={settings.header} onChange={(header) => onSettings({ header })} />}
    </Group>
  )
}
