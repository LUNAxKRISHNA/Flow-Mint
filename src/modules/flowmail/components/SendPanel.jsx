import { useState } from "react"
import { CheckCircle2, Paperclip } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import RowStepper from "@/shared/editor/RowStepper"
import ErrorNote from "@/shared/page/ErrorNote"
import WarningNote from "@/shared/page/WarningNote"
import { MAX_EMAILS } from "../lib/batch"
import { fillHtml } from "../lib/html"
import { isAddress, subjectFor } from "../lib/message"
import MessagePreview from "./MessagePreview"

const STATUS_TEXT = { ready: "Waiting", sent: "Sent", unsure: "May have been sent", invalid: "No valid address", noFile: "No file found" }

const rowsWord = (count) => `${count} ${count === 1 ? "row" : "rows"}`

/** Shows one email as it will be sent, sends a test, and follows every row. */
export default function SendPanel({ plan, problems, run, isTesting, isBusy, notice, sendTest, sendAgain, missing, canStore, rows, columns, hasText, settings, filesOf }) {
  const [rowIndex, setRowIndex] = useState(0)
  const [testAddress, setTestAddress] = useState("")

  if (rows.length === 0) {
    return <p className="flex h-full min-h-[200px] items-center justify-center p-8 text-center text-sm text-foreground/70">Add your list to see each email here.</p>
  }

  const shownIndex = Math.min(rowIndex, rows.length - 1) // a new list can be shorter
  const row = rows[shownIndex]
  const shownFiles = filesOf(shownIndex)
  const count = (status) => plan.filter((email) => email.status === status).length
  const waiting = count("ready")
  const unsure = count("unsure")
  const repeats = plan.filter((email) => email.isRepeat).length
  const gaps = columns.map((header) => [header, rows.filter((r) => !r[header].trim()).length]).filter(([, empty]) => empty > 0)
  const others = [[unsure, "may have been sent"], [count("invalid"), "without a valid address"], [count("noFile"), "without a file"]].filter(([number]) => number > 0)

  return (
    <div className="mx-auto max-w-2xl space-y-5 p-4 sm:p-6">
      {notice?.type === "error" && <ErrorNote><p>{notice.text}</p></ErrorNote>}
      {notice?.type === "done" && (
        <p role="status" className="flex items-center gap-3 rounded-sm border border-primary-ink/30 bg-primary/10 p-3 text-sm">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-primary-ink" /> {notice.text}
        </p>
      )}

      {run && (
        <div className="space-y-2 rounded-sm border border-foreground/20 bg-card p-4">
          <p role="status" className="text-sm font-bold tabular-nums">{run.done} / {run.total} done</p>
          <progress aria-label="Emails done" value={run.done} max={run.total} className="block h-2 w-full accent-primary-ink" />
          <p className="text-xs text-foreground/70">Stay on this page and keep it in view. Leaving it stops the sending, and browsers slow down tabs in the background.</p>
        </div>
      )}

      {!run && (
        <>
          <section aria-label="Preview" className="corner-marks relative rounded-sm border border-foreground/20 bg-card">
            <div className="flex items-center justify-between border-b border-foreground/15 py-1 pl-4 pr-1">
              <h2 className="text-sm font-bold">Preview</h2>
              <div className="flex items-center"><RowStepper rowIndex={shownIndex} rowCount={rows.length} onChange={setRowIndex} /></div>
            </div>
            <div className="space-y-2 p-4 text-sm">
              <p className="break-words"><span className="text-foreground/70">To:</span> {plan[shownIndex].address || "No address"}</p>
              <p className="break-words font-bold">{subjectFor(settings.subject, row) || "No subject yet"}</p>
              {hasText ? <MessagePreview html={fillHtml(settings.body, row)} /> : <p>No message yet</p>}
              {settings.attach !== "none" && (
                <p className="flex items-center gap-2 text-xs text-foreground/70">
                  <Paperclip className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{shownFiles?.map((file) => file.name).join(", ") ?? "No file found"}</span>
                </p>
              )}
            </div>
          </section>

          {missing ? (
            <p role="status" className="text-sm text-foreground/70">Before you can send: {missing}</p>
          ) : (
            <form className="space-y-1.5" onSubmit={(e) => { e.preventDefault(); sendTest(shownIndex, testAddress.trim()) }}>
              <label htmlFor="test-address" className="text-xs font-medium">Send this one to yourself first</label>
              <div className="flex gap-2">
                <Input id="test-address" type="email" placeholder="you@example.com" value={testAddress} onChange={(e) => setTestAddress(e.target.value)} className="h-9 rounded-sm border-foreground/30 bg-card" />
                <Button type="submit" variant="outline" size="sm" disabled={isBusy || shownFiles === null || !isAddress(testAddress.trim())}>
                  {isTesting ? "Sending…" : "Send test"}
                </Button>
              </div>
              <p className="text-xs text-foreground/70">Emails and their files go through Google. FlowMint can send for you, but it cannot read your mail. <a href="/privacy" target="_blank" className="underline underline-offset-2">Privacy policy</a></p>
            </form>
          )}

          {(repeats > 0 || gaps.length > 0 || waiting > MAX_EMAILS || !canStore) && (
            <WarningNote>
              <ul className="space-y-1">
                {repeats > 0 && <li>{rowsWord(repeats)} {repeats === 1 ? "has" : "have"} an address that is already in the list. Every row is sent, so these people get more than one email.</li>}
                {gaps.map(([header, empty]) => <li key={header}>{header} is empty in {rowsWord(empty)}.</li>)}
                {waiting > MAX_EMAILS && <li>Only {MAX_EMAILS} emails are sent at a time, because Gmail limits how many you can send in a day. Send the rest after 24 hours.</li>}
                {!canStore && <li>This browser does not store mailings, so FlowMail forgets who got an email when you leave this page.</li>}
              </ul>
            </WarningNote>
          )}
        </>
      )}

      {settings.header && (
        <section aria-label="Emails" className="space-y-2">
          <p className="text-sm">
            <strong>{count("sent")}</strong> sent, <strong>{waiting}</strong> waiting
            {others.map(([number, text]) => <span key={text}>, <strong>{number}</strong> {text}</span>)}
          </p>
          <ul tabIndex={0} aria-label="Status of each row" className="max-h-72 divide-y divide-foreground/10 overflow-y-auto rounded-sm border border-foreground/20 bg-card text-sm">
            {plan.map(({ index, address, key, status }) => (
              <li key={index} className="flex flex-wrap items-baseline justify-between gap-x-4 px-3 py-2">
                <span className="min-w-0 truncate">{address || `Row ${index + 1}`}</span>
                <span className="text-xs text-foreground/70">{problems[key] && status === "ready" ? "Not sent" : STATUS_TEXT[status]}</span>
                {problems[key] && <span className="w-full text-xs text-red-700">{problems[key]}</span>}
              </li>
            ))}
          </ul>
          {!run && (unsure > 0 || count("sent") > 0) && (
            <div className="flex flex-wrap items-center gap-2">
              {unsure > 0 && (
                <>
                  <p className="w-full text-xs text-foreground/70">Look in the Sent folder of your Gmail before you send the unsure ones again.</p>
                  <Button variant="outline" size="sm" disabled={isBusy} onClick={() => sendAgain("unsure")}>Send unsure ones again</Button>
                </>
              )}
              <Button variant="ghost" size="sm" disabled={isBusy} onClick={() => sendAgain("all")}>Start over with every row</Button>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
