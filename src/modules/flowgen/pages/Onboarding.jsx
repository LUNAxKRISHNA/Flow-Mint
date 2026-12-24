import { useEffect, useRef, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { AlertCircle } from "lucide-react"
import * as m from "framer-motion/m"
import FileDrop from "@/shared/files/FileDrop"
import { usePageTitle } from "@/shared/page/usePageTitle"
import { createProject, listProjects } from "@/shared/storage/projects"
import { blankProject } from "../lib/project"
import { TemplateError, makeThumbnail, readTemplate } from "../lib/template"

const FACTS = [
  ["Formats", "PNG, JPG, WebP, or PDF. Only the first page of a PDF is used."],
  ["Size", "At least 1800 px wide gives the sharpest result."],
  ["Layout", "Leave blank space where names, dates, and other text will go."],
  ["Privacy", "The file stays on this device. It is not uploaded."],
]

export default function Onboarding() {
  usePageTitle("New project")
  const navigate = useNavigate()
  const [step, setStep] = useState(null) // what is happening to the file, or null
  const [error, setError] = useState(null)
  const [projectCount, setProjectCount] = useState(0)
  const isHere = useRef(true)

  useEffect(() => {
    isHere.current = true
    listProjects().then((projects) => setProjectCount(projects.length), () => {})
    return () => { isHere.current = false }
  }, [])

  /** Make a project from the file and open it, unless the user has left the page. */
  const handleFile = async (file) => {
    setError(null)
    setStep("Opening the file")
    let template
    try {
      template = await readTemplate(file, setStep)
    } catch (err) {
      if (!(err instanceof TemplateError)) console.error("Could not read template:", err)
      setError(err instanceof TemplateError ? err.message : "This file could not be opened. Try again.")
      setStep(null)
      return
    }

    const { image, pageSize } = template
    const name = file.name.replace(/\.[^.]+$/, "") || file.name
    setStep("Opening the editor")
    const thumbnail = await makeThumbnail(image)
    if (!isHere.current) return
    try {
      const project = blankProject({ name, pageSize, thumbnail })
      await createProject(project, image)
      if (isHere.current) navigate(`/flowgen/${project.id}`)
    } catch (err) {
      // The browser would not store it, but the user can still work and export
      const project = { ...blankProject({ name, pageSize }), templateImage: image }
      if (isHere.current) navigate("/flowgen/unsaved", { state: { project, storageError: err.message } })
    }
  }

  return (
    <div className="relative min-h-screen w-full bg-background system-grid overflow-hidden flex items-center justify-center font-['Space_Grotesk'] pt-24 pb-16">
      <main className="relative w-full max-w-5xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-10 lg:gap-14 lg:items-end">
        <m.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="font-mono text-[10px] tracking-[0.2em] text-foreground/65 uppercase block mb-3">§ 01 — New project</span>
          <h1 className="font-bold text-[28px] xs:text-[36px] md:text-[56px] leading-none tracking-tight text-foreground">
            LOAD YOUR<br />
            <span className="text-primary">BLUEPRINT.</span>
          </h1>
          <p className="text-sm text-foreground/70 mt-4 max-w-md leading-relaxed">
            Start with the design that every document shares, such as a certificate. You add the text fields next.
          </p>
          {projectCount > 0 && (
            <Link to="/flowgen" className="inline-block mt-4 text-sm underline underline-offset-4 decoration-primary decoration-2 hover:decoration-foreground">
              Open a saved project ({projectCount})
            </Link>
          )}

          <FileDrop
            className="relative corner-marks mt-8 min-h-[260px]"
            accept="image/*,.pdf,application/pdf"
            title="Drop your template here, or click to browse"
            hint="PNG, JPG, WebP, or PDF"
            busy={step}
            onFile={handleFile}
          />

          {error && (
            <div role="alert" className="mt-4 p-3 bg-red-500/10 border border-red-500/20 flex items-center gap-3 text-red-700 text-sm">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}
        </m.div>

        <dl className="border border-foreground/15 bg-white/60 divide-y divide-foreground/10">
          {FACTS.map(([term, text]) => (
            <div key={term} className="p-4">
              <dt className="font-mono text-[10px] tracking-[0.2em] text-foreground/65 uppercase">{term}</dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-foreground/80">{text}</dd>
            </div>
          ))}
        </dl>
      </main>
    </div>
  )
}
