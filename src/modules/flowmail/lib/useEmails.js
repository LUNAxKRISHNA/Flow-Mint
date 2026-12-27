import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { getProject, forgetEmails, ProjectError, recordEmail } from "@/shared/storage/projects"
import { MAX_EMAILS, planEmails, sendEmails } from "./batch"
import { GmailError, sendMessage, signIn } from "./gmail"
import { fillHtml, toEmailHtml, toText } from "./html"
import { buildMessage, MAX_FILE_BYTES, subjectFor } from "./message"

const SPARE_TIME = 60_000 // ms; a sign-in that ends sooner than this counts as ended

const messageOf = (err) => {
  if (err instanceof GmailError || err instanceof ProjectError) return err.message
  console.error("Sending email failed:", err)
  return "Something went wrong, so sending stopped. Rows that were sent are marked, and you can continue with the rest."
}

/**
 * Sends the emails of a project, and keeps what the email window shows.
 *
 * @param {Object} options
 * @param {Object} options.project
 * @param {boolean} options.canStore - False when the browser does not store projects.
 * @param {Object[]} options.rows
 * @param {{ header: string, subject: string, body: string }} options.settings - The body is HTML.
 * @param {(index: number) => { name: string, blob: Blob }[] | null} options.filesOf - Null when the file of a row is missing. Must be memoised.
 */
export function useEmails({ project, canStore, rows, settings, filesOf }) {
  const [emailed, setEmailed] = useState(project.emailed ?? {}) // { key: "sent" | "unsure" }
  const [problems, setProblems] = useState({}) // { key: message } since the window opened
  const [run, setRun] = useState(null) // { done, total } while sending
  const [isTesting, setIsTesting] = useState(false)
  const [notice, setNotice] = useState(null) // { type: "error" | "done", text }
  const access = useRef(null) // { token, expiresAt }
  const abort = useRef(null)

  const { header } = settings
  const plan = useMemo(() => planEmails(rows, header, emailed, (i) => filesOf(i) !== null), [rows, header, emailed, filesOf])

  const isSending = run !== null
  useEffect(() => {
    if (!isSending) return
    const askFirst = (e) => e.preventDefault()
    window.addEventListener("beforeunload", askFirst)
    return () => window.removeEventListener("beforeunload", askFirst)
  }, [isSending])
  useEffect(() => () => abort.current?.abort(), [])

  const hasAccess = () => access.current !== null && access.current.expiresAt - SPARE_TIME > Date.now()
  const getAccess = async () => {
    if (!hasAccess()) access.current = await signIn()
  }

  const send = async (raw) => {
    if (!hasAccess()) {
      access.current = null
      throw new GmailError("stopped", "Your Google sign-in has ended. Sign in again to continue.")
    }
    await sendMessage(access.current.token, raw)
  }

  const prepare = (index, to) => {
    const files = filesOf(index) ?? []
    if (files.reduce((sum, { blob }) => sum + blob.size, 0) > MAX_FILE_BYTES) {
      throw new GmailError("rejected", `The files are over ${MAX_FILE_BYTES / 1e6} MB, which is too large for an email.`)
    }
    const html = fillHtml(settings.body, rows[index])
    return buildMessage({
      to,
      subject: subjectFor(settings.subject, rows[index]),
      text: toText(html),
      html: toEmailHtml(html),
      files,
    })
  }

  const fail = (err) => {
    // A sign-in that Google refuses is of no use, so ask again next time
    if (err instanceof GmailError && err.kind === "stopped") access.current = null
    setNotice({ type: "error", text: messageOf(err) })
  }

  const sendTest = async (index, to) => {
    setNotice(null)
    setIsTesting(true)
    try {
      await getAccess()
      await send(await prepare(index, to))
      setNotice({ type: "done", text: `Test sent to ${to}. Check the text, any files, and who it is from.` })
    } catch (err) {
      fail(err)
    } finally {
      setIsTesting(false)
    }
  }

  const record = async (key, state) => {
    if (canStore) await recordEmail(project.id, key, state)
    setEmailed((prev) => {
      const next = { ...prev }
      if (state) next[key] = state
      else delete next[key]
      return next
    })
  }

  const sendWaiting = async (signal) => {
    // Another tab may have sent some since this one was opened
    const latest = canStore ? ((await getProject(project.id))?.emailed ?? {}) : emailed
    setEmailed(latest)
    const emails = planEmails(rows, header, latest, (i) => filesOf(i) !== null).filter((email) => email.status === "ready").slice(0, MAX_EMAILS)
    setProblems({})
    setRun({ done: 0, total: emails.length })

    let sent = 0
    await sendEmails({
      emails,
      prepare: async (email) => prepare(email.index, email.address),
      send,
      record: async (key, state) => {
        await record(key, state)
        if (state !== "sent") return
        sent++
        setRun((prev) => prev && { ...prev, done: prev.done + 1 })
      },
      onProblem: (email, message) => {
        setProblems((prev) => ({ ...prev, [email.key]: message }))
        setRun((prev) => prev && { ...prev, done: prev.done + 1 })
      },
      signal,
    })
    setNotice(sent === emails.length
      ? { type: "done", text: `Finished. ${sent} of ${emails.length} sent.` }
      : { type: "error", text: `${sent} of ${emails.length} sent. The list shows what went wrong with the others.` })
  }

  const start = async () => {
    setNotice(null)
    const controller = new AbortController()
    abort.current = controller
    try {
      await getAccess()
      // Two tabs with the same project must not send at the same time
      await navigator.locks.request(`flowmint-email-${project.id}`, { ifAvailable: true }, async (lock) => {
        if (!lock) throw new GmailError("busy", "This mailing is already being sent in another tab.")
        await sendWaiting(controller.signal)
      })
    } catch (err) {
      if (controller.signal.aborted) setNotice({ type: "done", text: "Stopped. You can continue with the rest at any time." })
      else fail(err)
    } finally {
      setRun(null)
    }
  }

  const stop = useCallback(() => abort.current?.abort(), [])

  /** Make rows ready to send again: only the unsure ones, or all of them. */
  const sendAgain = async (which) => {
    setNotice(null)
    try {
      if (which === "all") {
        if (canStore) await forgetEmails(project.id)
        setEmailed({})
      } else {
        for (const { key, status } of plan) if (status === "unsure") await record(key, null)
      }
      setProblems({})
    } catch (err) {
      fail(err)
    }
  }

  return { plan, problems, run, isTesting, notice, sendTest, start, stop, sendAgain }
}
