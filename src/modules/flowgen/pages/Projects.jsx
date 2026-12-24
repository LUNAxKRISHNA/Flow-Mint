import { useEffect, useRef } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import ErrorNote from "@/shared/page/ErrorNote"
import PageHeader from "@/shared/page/PageHeader"
import { usePageTitle } from "@/shared/page/usePageTitle"
import ProjectGrid from "@/shared/projects/ProjectGrid"
import { useProjects } from "@/shared/projects/useProjects"

const countFields = ({ placeholders: { length } }) => `${length} field${length !== 1 ? "s" : ""}`

export default function Projects() {
  usePageTitle("Your projects")
  const navigate = useNavigate()
  const { projects, error, apply } = useProjects("flowgen")
  const isFirstLoad = useRef(true)

  // Nothing to choose from yet, so go straight to the upload page
  useEffect(() => {
    if (!projects) return
    if (isFirstLoad.current && projects.length === 0 && !error) navigate("/flowgen/new", { replace: true })
    isFirstLoad.current = false
  }, [projects, error, navigate])

  if (!projects) return <div className="min-h-screen" />

  return (
    <main className="min-h-screen system-grid pt-28 pb-16">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <PageHeader
          label="01 — FlowGen"
          title="Your"
          accent="projects."
          action={
            <Button asChild className="self-start sm:self-auto font-bold">
              <Link to="/flowgen/new"><Plus /> New project</Link>
            </Button>
          }
        >
          Saved in this browser only, so clearing its site data removes them. CSV files are not saved.
        </PageHeader>

        <div className="mt-10 space-y-6">
          {error && <ErrorNote>{error}</ErrorNote>}
          {projects.length === 0 && !error && (
            <p className="text-sm text-foreground/65">No projects yet. Start one by uploading a template.</p>
          )}
          <ProjectGrid projects={projects} apply={apply} describe={countFields} />
        </div>
      </div>
    </main>
  )
}
