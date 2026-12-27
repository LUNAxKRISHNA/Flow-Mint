import { useEffect, useMemo, useState } from "react"
import { Search } from "lucide-react"
import Footer from "@/components/layout/Footer"
import ToolGrid from "@/components/tools/ToolGrid"
import { Input } from "@/components/ui/input"
import { LIVE_TOOLS, TOOLS } from "@/modules/registry"
import { findTools } from "@/modules/search"
import ErrorNote from "@/shared/page/ErrorNote"
import PageHeader from "@/shared/page/PageHeader"
import { usePageTitle } from "@/shared/page/usePageTitle"
import ProjectGrid from "@/shared/projects/ProjectGrid"
import { useProjects } from "@/shared/projects/useProjects"

const RECENT_COUNT = 6
const SEARCH_FROM = 5 // live tools; a shorter list can be read at a glance
const LONGEST_WAIT = 500 // ms

const CATEGORIES = [...new Set(TOOLS.map((tool) => tool.category))]
const toolName = (project) => TOOLS.find((tool) => tool.id === project.tool)?.name ?? "Project"

export default function Tools() {
  usePageTitle("Tools")
  const { projects, error, apply } = useProjects()
  const [isLate, setIsLate] = useState(false)

  // Wait for the projects above the tools so that nothing jumps, but not for long
  useEffect(() => {
    const timer = setTimeout(() => setIsLate(true), LONGEST_WAIT)
    return () => clearTimeout(timer)
  }, [])

  return (
    <>
      <main className="min-h-screen system-grid pt-28 pb-24">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <PageHeader label="Tools" title="Pick a" accent="tool.">
            Everything runs in your browser. Your files stay on this device unless you email them, and there is no account.
          </PageHeader>

          {(projects || isLate) && (
            <>
              {error && <div className="mt-10"><ErrorNote>Your saved projects cannot be shown. {error}</ErrorNote></div>}
              {projects?.length > 0 && (
                <section aria-labelledby="recent" className="mt-12">
                  <h2 id="recent" className="mb-4 text-xl font-bold tracking-tight">Recent projects</h2>
                  <ProjectGrid compact projects={projects.slice(0, RECENT_COUNT)} apply={apply} describe={toolName} />
                </section>
              )}
              <AllTools />
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  )
}

function AllTools() {
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState(null)
  const found = useMemo(() => findTools(TOOLS, query, category), [query, category])

  return (
    <section aria-labelledby="all-tools" className="mt-12">
      <h2 id="all-tools" className="mb-4 text-xl font-bold tracking-tight">All tools</h2>
      {LIVE_TOOLS.length >= SEARCH_FROM && (
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground/65" aria-hidden="true" />
            <Input type="search" aria-label="Search tools" placeholder="Search, such as merge" className="bg-white pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          {[null, ...CATEGORIES].map((name) => (
            <button
              key={name ?? "All"}
              type="button"
              aria-pressed={category === name}
              onClick={() => setCategory(name)}
              className="h-10 rounded-sm border border-foreground/25 bg-white px-4 text-sm font-medium hover:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
            >
              {name ?? "All"}
            </button>
          ))}
        </div>
      )}
      <ToolGrid tools={found} />
      {found.length === 0 && <p role="status" className="text-sm text-foreground/70">No tool matches this search.</p>}
    </section>
  )
}
