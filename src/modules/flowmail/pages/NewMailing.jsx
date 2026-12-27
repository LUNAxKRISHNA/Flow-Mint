import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Files, MessageSquareText, Paperclip } from "lucide-react"
import { getHandedWork } from "@/shared/mail/handoff"
import PageHeader from "@/shared/page/PageHeader"
import { usePageTitle } from "@/shared/page/usePageTitle"
import { createProject } from "@/shared/storage/projects"
import LimitsNotice from "../components/LimitsNotice"
import { ATTACHMENTS, blankMailing, openHandedWork } from "../lib/mailing"

const ICONS = { each: Files, same: Paperclip, none: MessageSquareText }

/** Starts a mailing. Work that another tool just handed over opens at once. */
export default function NewMailing() {
  usePageTitle("New mailing")
  const navigate = useNavigate()
  const [isOpening, setIsOpening] = useState(false)
  const [handed] = useState(() => {
    const work = getHandedWork()
    return work && !work.mailingId ? work : null
  })

  useEffect(() => {
    if (!handed) return
    let active = true
    openHandedWork(handed).then(
      (mailing) => { if (active) navigate(`/flowmail/${mailing.id}`, { replace: true }) },
      (err) => {
        // The browser would not store it, but the user can still send
        if (!active) return
        const project = blankMailing("each", handed.source)
        handed.mailingId = project.id
        navigate("/flowmail/unsaved", { replace: true, state: { project, storageError: err.message } })
      }
    )
    return () => { active = false }
  }, [handed, navigate])

  if (handed) return <div className="min-h-screen" />

  const start = async (attach) => {
    if (isOpening) return
    setIsOpening(true)
    const project = blankMailing(attach)
    try {
      await createProject(project, null)
      navigate(`/flowmail/${project.id}`)
    } catch (err) {
      navigate("/flowmail/unsaved", { state: { project, storageError: err.message } })
    }
  }

  return (
    <main className="min-h-screen system-grid pt-28 pb-16">
      <LimitsNotice />
      <div className="mx-auto max-w-5xl px-6 md:px-12">
        <PageHeader label="06 — New mailing" title="Email your" accent="whole list.">
          Everyone gets their own email, sent from your Gmail account. What should it carry? You can change this later.
        </PageHeader>
        <ul className="mt-10 grid gap-4 sm:grid-cols-3">
          {Object.entries(ATTACHMENTS).map(([attach, { label, detail }]) => {
            const Icon = ICONS[attach]
            return (
              <li key={attach}>
                <button
                  type="button"
                  onClick={() => start(attach)}
                  className="flex h-full w-full flex-col items-start rounded-sm border border-foreground/25 bg-white p-6 text-left transition-colors hover:border-foreground"
                >
                  <Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
                  <span className="mt-5 text-lg font-bold tracking-tight">{label}</span>
                  <span className="mt-1 text-sm leading-relaxed text-foreground/70">{detail}</span>
                </button>
              </li>
            )
          })}
        </ul>
        <p className="mt-6 text-sm text-foreground/70">Making certificates in FlowGen? Click <strong>Email</strong> there, and they come here with your list.</p>
      </div>
    </main>
  )
}
