import { useEffect, useState } from "react"
import { Link, useLocation, useParams } from "react-router-dom"
import { Button } from "@/components/ui/button"
import MessageScreen from "@/shared/page/MessageScreen"
import { usePageTitle } from "@/shared/page/usePageTitle"
import { getProject } from "@/shared/storage/projects"

/**
 * Loads the project named in the address, then shows the editor of a tool.
 * @param {string} props.tool
 * @param {React.ComponentType<{ project: Object, storageError: string | null }>} props.Editor
 */
export default function OpenProject({ tool, Editor }) {
  const { id } = useParams()
  const location = useLocation()
  const [loaded, setLoaded] = useState(null) // { id, project, error }

  // Set by the page that made the project when the browser would not store it
  const unsaved = id === "unsaved" ? location.state : null

  useEffect(() => {
    if (unsaved) return
    let active = true
    getProject(id).then(
      (project) => active && setLoaded({ id, project: project?.tool === tool ? project : null }),
      (error) => active && setLoaded({ id, error })
    )
    return () => { active = false }
  }, [id, tool, unsaved])

  usePageTitle(unsaved?.project.name ?? (loaded?.id === id ? loaded.project?.name ?? "Project not found" : null))

  if (unsaved) return <Editor project={unsaved.project} storageError={unsaved.storageError} />
  if (loaded?.id !== id) return <div className="min-h-screen" />
  if (loaded.project) return <Editor key={id} project={loaded.project} storageError={null} />

  return (
    <MessageScreen
      title={loaded.error ? "This project could not be opened" : "Project not found"}
      text={loaded.error?.message ?? "It may have been deleted, or it was made in another browser. Projects stay in the browser where they were created."}
    >
      <Button asChild><Link to={`/${tool}`}>Go to your projects</Link></Button>
    </MessageScreen>
  )
}
