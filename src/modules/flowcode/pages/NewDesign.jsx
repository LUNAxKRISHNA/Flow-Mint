import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { FileSpreadsheet, IdCard, Link2, Wifi } from "lucide-react"
import PageHeader from "@/shared/page/PageHeader"
import { usePageTitle } from "@/shared/page/usePageTitle"
import { createProject } from "@/shared/storage/projects"
import { CONTENT_TYPES } from "../lib/content"
import { blankProject } from "../lib/project"

const ICONS = { text: Link2, wifi: Wifi, contact: IdCard }

export default function NewDesign() {
  usePageTitle("New QR code")
  const navigate = useNavigate()
  const [isOpening, setIsOpening] = useState(false)

  const start = async (mode, type) => {
    if (isOpening) return
    setIsOpening(true)
    const project = blankProject(mode, type)
    try {
      await createProject(project, null)
      navigate(`/flowcode/${project.id}`)
    } catch (err) {
      // The browser would not store it, but the user can still work and export
      navigate("/flowcode/unsaved", { state: { project, storageError: err.message } })
    }
  }

  return (
    <main className="min-h-screen system-grid pt-28 pb-16">
      <div className="mx-auto max-w-5xl px-6 md:px-12">
        <PageHeader label="02 — New design" title="Make a" accent="QR code.">
          Choose what people get when they scan it. You can change this later.
        </PageHeader>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2">
          {Object.entries(CONTENT_TYPES).map(([type, { label, detail }]) => (
            <StartCard key={type} icon={ICONS[type]} label={label} detail={detail} onClick={() => start("one", type)} />
          ))}
          <StartCard isAccent icon={FileSpreadsheet} label="Many from a CSV" detail="One design, and a code for every row" onClick={() => start("csv")} />
        </ul>
      </div>
    </main>
  )
}

function StartCard({ icon: Icon, label, detail, isAccent, onClick }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className={`flex h-full w-full flex-col items-start rounded-sm border border-foreground/25 p-6 text-left transition-colors hover:border-foreground ${isAccent ? "bg-primary/20" : "bg-white"}`}
      >
        <Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
        <span className="mt-5 text-lg font-bold tracking-tight">{label}</span>
        <span className="mt-1 text-sm leading-relaxed text-foreground/70">{detail}</span>
      </button>
    </li>
  )
}
