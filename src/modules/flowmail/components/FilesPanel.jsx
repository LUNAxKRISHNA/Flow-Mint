import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Choice, Group } from "@/shared/editor/controls"
import FileDrop from "@/shared/files/FileDrop"
import { formatSize } from "@/shared/files/formatSize"
import ErrorNote from "@/shared/page/ErrorNote"
import WarningNote from "@/shared/page/WarningNote"
import { addFiles } from "../lib/files"
import { ATTACHMENTS } from "../lib/mailing"
import { MAX_FILE_BYTES } from "../lib/message"
import ColumnSelect from "./ColumnSelect"

const OPTIONS = Object.fromEntries(Object.entries(ATTACHMENTS).map(([key, { short }]) => [key, short]))
const count = (number, noun) => `${number} ${noun}${number === 1 ? "" : "s"}`

/** Chooses the files, and which row gets which. */
export default function FilesPanel({ files, csv, matches, numbered, isLinked, settings, onFiles, onSettings }) {
  const [isReading, setIsReading] = useState(false)
  const [error, setError] = useState(null)
  const { attach, fileHeader } = settings

  const handleFiles = async (chosen) => {
    setIsReading(true)
    const result = await addFiles(files, chosen)
    setIsReading(false)
    setError(result.error)
    onFiles(result.files)
  }

  const size = files.reduce((sum, { blob }) => sum + blob.size, 0)
  const found = matches.filter(Boolean).length

  return (
    <Group title="3. Files">
      <Choice label="Attach to each email" options={OPTIONS} value={attach} onChange={(next) => onSettings({ attach: next })} />
      {attach !== "none" && (
        <>
          {error && <ErrorNote>{error}</ErrorNote>}
          <FileDrop
            className="p-4 sm:p-5"
            title={files.length > 0 ? "Add more files" : "Drop your files here, or click to browse"}
            hint={attach === "each" ? "Choose all files together, or a ZIP such as the one FlowGen downloads" : `Up to ${MAX_FILE_BYTES / 1e6} MB together`}
            busy={isReading ? "Reading the files" : null}
            onFiles={handleFiles}
          />
          {files.length > 0 && (
            <div className="flex items-center justify-between gap-3 text-sm">
              <p className="min-w-0 truncate"><strong>{files.length === 1 ? files[0].name : count(files.length, "file")}</strong>, {formatSize(size)}</p>
              <Button variant="ghost" size="sm" onClick={() => { onFiles([]); setError(null) }}>Remove {files.length === 1 ? "it" : "all"}</Button>
            </div>
          )}
          {attach === "same" && size > MAX_FILE_BYTES && <ErrorNote>These files are too large for one email. The limit is {MAX_FILE_BYTES / 1e6} MB together.</ErrorNote>}
          {attach === "each" && files.length > 0 && csv && (
            isLinked ? (
              <p role="status" className="text-sm text-foreground/70">Every row already has its own file. Nothing to match.</p>
            ) : (
              <>
                <ColumnSelect label="Column that the files are named after" headers={csv.headers} value={fileHeader} onChange={(header) => onSettings({ fileHeader: header })} />
                <p role="status" className="text-sm text-foreground/70">{found} of {count(matches.length, "row")} {found === 1 ? "has" : "have"} a file.</p>
                {numbered > 0 && (
                  <WarningNote>{count(numbered, "row")} {numbered === 1 ? "repeats" : "repeat"} a name, so numbered files such as Name_2 were given out in the order of your list. Check them before you send.</WarningNote>
                )}
              </>
            )
          )}
        </>
      )}
    </Group>
  )
}
