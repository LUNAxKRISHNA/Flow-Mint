import { useCallback, useEffect, useState } from "react"
import { listProjects } from "@/shared/storage/projects"

/**
 * Saved projects of one tool, or of every tool.
 * `projects` is null while loading. `apply` runs a change, then loads the new list.
 */
export function useProjects(tool) {
  const [projects, setProjects] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let active = true
    listProjects(tool).then(
      (list) => { if (active) setProjects(list) },
      (err) => {
        if (!active) return
        setProjects([])
        setError(err.message)
      }
    )
    return () => { active = false }
  }, [tool])

  const apply = useCallback(async (change) => {
    try {
      await change()
      setProjects(await listProjects(tool))
      setError(null)
    } catch (err) {
      setError(err.message)
    }
  }, [tool])

  return { projects, error, apply }
}
