import { useId, useState } from "react"
import { FileSpreadsheet } from "lucide-react"
import { Label } from "@/components/ui/label"
import { openCsv, rowLimitError } from "@/shared/csv/csv"
import { MAX_ROWS } from "@/shared/export/formats"
import FileDrop from "@/shared/files/FileDrop"
import ErrorNote from "@/shared/page/ErrorNote"
import WarningNote from "@/shared/page/WarningNote"
import { nameRows } from "../lib/rows"
import { FIELD_CLASS, Group } from "@/shared/editor/controls"

/** Chooses a CSV file and what its columns are for. */
export default function CsvPanel({ csv, missingFileName, columns, checked, onCsv, onColumn }) {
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
    <Group title="Data">
      {error && <ErrorNote>{error}</ErrorNote>}
      {!csv && missingFileName && (
        <WarningNote>CSV files are not saved with designs. Add <strong className="break-all">{missingFileName}</strong> again to continue. Your column choices are kept.</WarningNote>
      )}
      {csv && (
        <div className="flex items-center gap-3 rounded-sm border border-foreground/20 bg-card p-3">
          <FileSpreadsheet className="h-5 w-5 shrink-0 text-foreground/65" />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{csv.fileName}</p>
            <p className="text-xs text-foreground/70">{csv.rows.length} {csv.rows.length === 1 ? "row" : "rows"}</p>
          </div>
        </div>
      )}
      <FileDrop
        className="p-4 sm:p-5"
        accept=".csv"
        title={csv ? "Use another file" : "Drop your CSV here, or click to browse"}
        hint={csv ? "Drop it here, or click to browse" : `Column names in the first row, and up to ${MAX_ROWS} rows below`}
        busy={isReading ? "Reading the file" : null}
        onFile={handleFile}
      />

      {csv && (
        <>
          {csv.warnings.length > 0 && <WarningNote><ul className="space-y-1">{csv.warnings.map((text) => <li key={text}>{text}</li>)}</ul></WarningNote>}
          <Column label="Content of the code" headers={csv.headers} value={columns.content} onChange={(column) => onColumn("content", column)} />
          {checked.empty.length > 0 && <WarningNote>{nameRows(checked.empty)} {checked.empty.length === 1 ? "has" : "have"} no content, and will be left out.</WarningNote>}
          {checked.tooLong.length > 0 && <WarningNote>{nameRows(checked.tooLong)} {checked.tooLong.length === 1 ? "is" : "are"} too long for a code, and will be left out.</WarningNote>}
          <Column label="Caption below the code" none="Same for every code" headers={csv.headers} value={columns.caption} onChange={(column) => onColumn("caption", column)} />
          <Column label="Name files by" none={`First column (${csv.headers[0]})`} headers={csv.headers} value={columns.filename} onChange={(column) => onColumn("filename", column)} />
        </>
      )}
    </Group>
  )
}

function Column({ label, none, headers, value, onChange }) {
  const id = useId()
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs">{label}</Label>
      <select id={id} value={value ?? ""} onChange={(e) => onChange(e.target.value || null)} className={FIELD_CLASS}>
        {none && <option value="">{none}</option>}
        {headers.map((header) => <option key={header} value={header}>{header}</option>)}
      </select>
    </div>
  )
}
