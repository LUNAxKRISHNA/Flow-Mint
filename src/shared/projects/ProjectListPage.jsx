import { useEffect, useRef } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import ErrorNote from "@/shared/page/ErrorNote"
import PageHeader from "@/shared/page/PageHeader"
import { usePageTitle } from "@/shared/page/usePageTitle"
import ProjectGrid from "./ProjectGrid"
import { useProjects } from "./useProjects"

/**
 * Every project of one tool. Without any, it opens the page that makes the first.
 * @param {Object} props
 * @param {string} props.tool
 * @param {string} props.label    - Small text above the heading
 * @param {string} props.noun     - What this tool calls its projects, in the singular
 * @param {string} props.text     - What is saved and what is not
 * @param {Function} props.describe - Short text about a project
 */
export default function ProjectListPage({ tool, label, noun, text, describe }) {
  usePageTitle(`Your ${noun}s`)
  const navigate = useNavigate()
  const { projects, error, apply } = useProjects(tool)
  const isFirstLoad = useRef(true)
  const newPath = `/${tool}/new`

  useEffect(() => {
    if (!projects) return
    if (isFirstLoad.current && projects.length === 0 && !error) navigate(newPath, { replace: true })
    isFirstLoad.current = false
  }, [projects, error, navigate, newPath])

  if (!projects) return <div className="min-h-screen" />

  return (
    <main className="min-h-screen system-grid pt-28 pb-16">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <PageHeader
          label={label}
          title="Your"
          accent={`${noun}s.`}
          action={
            <Button asChild className="self-start sm:self-auto font-bold">
              <Link to={newPath}><Plus /> New {noun}</Link>
            </Button>
          }
        >
          {text}
        </PageHeader>

        <div className="mt-10 space-y-6">
          {error && <ErrorNote>{error}</ErrorNote>}
          {projects.length === 0 && !error && <p className="text-sm text-foreground/65">Nothing here yet.</p>}
          <ProjectGrid projects={projects} apply={apply} describe={describe} />
        </div>
      </div>
    </main>
  )
}
