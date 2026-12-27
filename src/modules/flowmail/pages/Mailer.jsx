import { useCallback, useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Mail, Square } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { matchHeader } from "@/shared/csv/csv"
import { useProjectSaving } from "@/shared/editor/useProjectSaving"
import WorkspaceHeader from "@/shared/editor/WorkspaceHeader"
import { getHandedWork } from "@/shared/mail/handoff"
import { usePageTitle } from "@/shared/page/usePageTitle"
import OpenProject from "@/shared/projects/OpenProject"
import FilesPanel from "../components/FilesPanel"
import ListPanel from "../components/ListPanel"
import MessagePanel from "../components/MessagePanel"
import SendPanel from "../components/SendPanel"
import LimitsNotice from "../components/LimitsNotice"
import { MAX_EMAILS } from "../lib/batch"
import { matchFiles } from "../lib/files"
import { loadSignIn } from "../lib/gmail"
import { toText, upgradeBody } from "../lib/html"
import { readFields } from "../lib/message"
import { useEmails } from "../lib/useEmails"

export default function Mailer() {
  return <OpenProject tool="flowmail" Editor={Workspace} />
}

const NO_ROWS = []
const NO_FILES = []

/** Keep columns that are still there, and look for the others by name. */
function chooseColumns(settings, headers, fileHeader = headers[0]) {
  const keep = (header) => (headers.includes(header) ? header : null)
  return {
    ...settings,
    header: keep(settings.header) ?? matchHeader("Email", headers) ?? null,
    fileHeader: keep(settings.fileHeader) ?? keep(fileHeader),
  }
}

function Workspace({ project, storageError }) {
  const navigate = useNavigate()
  const [work] = useState(() => {
    const handed = getHandedWork()
    return handed?.mailingId === project.id ? handed : null
  })
  const [name, setName] = useState(project.name)
  const [csv, setCsv] = useState(work?.csv ?? null)
  const [files, setFiles] = useState(work?.files ?? NO_FILES)
  const [settings, setSettings] = useState(() => {
    const saved = { ...project.settings, body: upgradeBody(project.settings.body) }
    return work ? chooseColumns({ ...saved, attach: "each", fileHeader: work.fileHeader }, work.csv.headers) : saved
  })
  const [panel, setPanel] = useState("write") // on small screens, where one panel fits
  const [isAsking, setIsAsking] = useState(false)
  usePageTitle(name || "Mailing")

  // Load the sign-in early: browsers only open its window straight after a click
  useEffect(() => { loadSignIn().catch(() => {}) }, []) // signing in tries again, and shows the problem

  const change = (changes) => setSettings((prev) => ({ ...prev, ...changes }))
  const handleCsv = (data) => {
    setCsv(data)
    setSettings((prev) => chooseColumns(prev, data.headers))
  }

  // ── Saving ───────────────────────────────────────────────────────────
  // The list and files are left out on purpose: they often hold personal details
  const csvFileName = csv?.fileName ?? project.csvFileName
  const savedData = useMemo(() => ({ name: name.trim() || "Mailing", settings, csvFileName }), [name, settings, csvFileName])
  const saving = useProjectSaving(project, savedData, storageError)

  // ── Who gets what ────────────────────────────────────────────────────
  const rows = csv?.rows ?? NO_ROWS
  const { attach, fileHeader } = settings
  // Files from another tool are in the order of its rows, so they need no matching by name
  const isLinked = work !== null && csv === work.csv && files === work.files
  const { matches, numbered } = useMemo(
    () => (isLinked ? { matches: files, numbered: 0 } : matchFiles(rows, fileHeader, files)),
    [isLinked, rows, fileHeader, files]
  )
  const filesOf = useCallback((index) => {
    if (attach === "none") return NO_FILES
    if (attach === "same") return files.length > 0 ? files : null
    return matches[index] ? [matches[index]] : null
  }, [attach, files, matches])

  const emails = useEmails({ project, canStore: saving.canSave, rows, settings, filesOf })
  const { plan, run, isTesting } = emails
  const isBusy = run !== null || isTesting

  const text = toText(settings.body)
  const { columns, unknown } = readFields(`${settings.subject}\n${text}`, csv?.headers ?? [])
  const missing = !csv ? "Add your list first."
    : !settings.header ? "Choose the column with the email addresses."
    : !settings.subject.trim() ? "Write a subject."
    : !text ? "Write a message."
    : unknown.length > 0 ? "Correct the names in the message that are not in your list."
    : attach !== "none" && files.length === 0 ? "Add the files."
    : null
  const waiting = missing ? 0 : Math.min(MAX_EMAILS, plan.filter((email) => email.status === "ready").length)

  const start = () => {
    setIsAsking(false)
    setPanel("send")
    emails.start()
  }

  const panelClass = (id) => `${panel === id ? "block" : "hidden"} lg:block min-h-0 overflow-y-auto`

  return (
    <div className="h-dvh w-full flex flex-col bg-background pt-16">
      <LimitsNotice />
      <WorkspaceHeader
        backLabel="Back to mailings"
        onBack={() => navigate("/flowmail")}
        name={
          <input
            aria-label="Name of this mailing"
            value={name}
            maxLength={100}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => setName(savedData.name)}
            className="block w-full truncate rounded-sm bg-transparent text-sm font-medium leading-tight hover:bg-foreground/5"
          />
        }
        saving={saving}
      >
        {run ? (
          <Button variant="outline" size="sm" onClick={emails.stop}><Square /> Stop</Button>
        ) : (
          <Button size="sm" className="font-bold" disabled={isBusy || waiting === 0} onClick={() => setIsAsking(true)}>
            <Mail /> Send {waiting > 0 ? `(${waiting})` : ""}
          </Button>
        )}
      </WorkspaceHeader>

      <div role="group" aria-label="Part to show" className="flex shrink-0 border-b border-foreground/20 bg-card lg:hidden">
        {[["write", "Write"], ["send", "Check and send"]].map(([id, label]) => (
          <button key={id} type="button" aria-pressed={panel === id} onClick={() => setPanel(id)} className="h-11 flex-1 border-b-2 border-transparent text-sm aria-pressed:border-foreground aria-pressed:font-bold">
            {label}
          </button>
        ))}
      </div>

      <main className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Nothing may change while emails are on their way */}
        <section aria-label="Write" inert={isBusy} className={`${panelClass("write")} bg-background ${isBusy ? "opacity-60" : ""}`}>
          <div className="mx-auto max-w-2xl">
            <ListPanel csv={csv} missingFileName={csvFileName} source={project.source} isLinked={isLinked} settings={settings} onCsv={handleCsv} onSettings={change} />
            <MessagePanel headers={csv?.headers ?? []} settings={settings} unknown={csv ? unknown : []} onSettings={change} />
            <FilesPanel files={files} csv={csv} matches={matches} numbered={numbered} isLinked={isLinked} settings={settings} onFiles={setFiles} onSettings={change} />
          </div>
        </section>
        <section aria-label="Check and send" className={`${panelClass("send")} system-grid border-foreground/20 bg-muted lg:border-l`}>
          <SendPanel {...emails} isBusy={isBusy} missing={missing} canStore={saving.canSave} rows={rows} columns={columns} hasText={text !== ""} settings={settings} filesOf={filesOf} />
        </section>
      </main>

      <Dialog open={isAsking} onOpenChange={setIsAsking}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send {waiting} {waiting === 1 ? "email" : "emails"}?</DialogTitle>
            <DialogDescription className="leading-relaxed text-foreground/70">
              They go out one by one from the Gmail account you choose. You can stop at any time, but an email that is sent cannot be taken back.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:space-x-0">
            <Button variant="ghost" onClick={() => setIsAsking(false)}>Cancel</Button>
            <Button onClick={start}><Mail /> Send</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
