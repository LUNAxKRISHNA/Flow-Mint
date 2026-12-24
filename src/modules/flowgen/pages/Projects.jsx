import { useCallback, useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { AlertCircle, Copy, FileImage, MoreVertical, Pencil, Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { usePageTitle } from "@/shared/page/usePageTitle"
import { deleteProject, duplicateProject, listProjects, renameProject } from "@/shared/storage/projects"

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" })

export default function Projects() {
  usePageTitle("Your projects")
  const navigate = useNavigate()
  const [projects, setProjects] = useState(null) // null while loading
  const [error, setError] = useState(null)
  const [dialog, setDialog] = useState(null) // { type: "rename" | "delete", project }

  useEffect(() => {
    let active = true
    listProjects().then(
      (list) => {
        if (!active) return
        // Nothing to choose from yet, so go straight to the upload page
        if (list.length === 0) navigate("/flowgen/new", { replace: true })
        else setProjects(list)
      },
      (err) => {
        if (!active) return
        setProjects([])
        setError(err.message)
      }
    )
    return () => { active = false }
  }, [navigate])

  /** Run a change, then show the new list or say what went wrong. */
  const apply = useCallback(async (change) => {
    setDialog(null)
    try {
      await change()
      setProjects(await listProjects())
      setError(null)
    } catch (err) {
      setError(err.message)
    }
  }, [])

  if (!projects) return <div className="min-h-screen" />

  return (
    <div className="min-h-screen system-grid font-['Space_Grotesk'] pt-28 pb-16">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div>
            <span className="font-mono text-[10px] tracking-[0.2em] text-foreground/65 uppercase block mb-3">§ 01 — FlowGen</span>
            <h1 className="font-bold text-[36px] md:text-[56px] leading-none tracking-tight">
              YOUR<br />
              <span className="text-primary">PROJECTS.</span>
            </h1>
            <p className="text-sm text-foreground/65 mt-4 max-w-md leading-relaxed">
              Saved in this browser only, so clearing its site data removes them. CSV files are not saved.
            </p>
          </div>
          <Button className="rounded-sm uppercase tracking-widest text-xs font-bold self-start sm:self-auto" onClick={() => navigate("/flowgen/new")}>
            <Plus /> New project
          </Button>
        </div>

        {error && (
          <div role="alert" className="mt-8 p-3 bg-red-500/10 border border-red-500/20 flex items-center gap-3 text-red-700 text-sm">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {projects.length === 0 && !error && (
          <p className="mt-12 text-sm text-foreground/65">No projects yet. Start one by uploading a template.</p>
        )}

        <ul className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onRename={() => setDialog({ type: "rename", project })}
              onDuplicate={() => apply(() => duplicateProject(project.id))}
              onDelete={() => setDialog({ type: "delete", project })}
            />
          ))}
        </ul>
      </div>

      {dialog?.type === "rename" && (
        <RenameDialog
          project={dialog.project}
          onClose={() => setDialog(null)}
          onRename={(name) => apply(() => renameProject(dialog.project.id, name))}
        />
      )}
      {dialog?.type === "delete" && (
        <DeleteDialog
          project={dialog.project}
          onClose={() => setDialog(null)}
          onDelete={() => apply(() => deleteProject(dialog.project.id))}
        />
      )}
    </div>
  )
}

function ProjectCard({ project, onRename, onDuplicate, onDelete }) {
  const fieldCount = project.placeholders.length

  return (
    <li className="relative sys-node rounded-sm bg-white/80 focus-within:ring-2 focus-within:ring-primary">
      <div className="h-44 border-b border-border/10 bg-[#f0f0ee] flex items-center justify-center p-4">
        {project.thumbnail
          ? <img src={project.thumbnail} alt="" className="max-h-full max-w-full shadow-md" />
          : <FileImage className="h-8 w-8 text-foreground/65" />}
      </div>
      <div className="flex items-center gap-2 p-4">
        <div className="min-w-0 flex-1">
          <h2 className="font-bold tracking-tight truncate" title={project.name}>
            {/* The link covers the whole card */}
            <Link to={`/flowgen/${project.id}`} className=" after:absolute after:inset-0">{project.name}</Link>
          </h2>
          <p className="text-xs text-foreground/65 mt-1">
            {fieldCount} field{fieldCount !== 1 ? "s" : ""} · Edited {dateFormat.format(project.updatedAt)}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative z-10 shrink-0" aria-label={`Actions for ${project.name}`}>
              <MoreVertical />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="font-['Space_Grotesk']">
            <DropdownMenuItem onSelect={onRename}><Pencil /> Rename</DropdownMenuItem>
            <DropdownMenuItem onSelect={onDuplicate}><Copy /> Duplicate</DropdownMenuItem>
            <DropdownMenuItem onSelect={onDelete} className="text-red-600 focus:text-red-600"><Trash2 /> Delete</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  )
}

function RenameDialog({ project, onClose, onRename }) {
  const [name, setName] = useState(project.name)
  const trimmed = name.trim()

  const handleSubmit = (e) => {
    e.preventDefault()
    if (trimmed) onRename(trimmed)
  }

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="font-['Space_Grotesk']">
        <form onSubmit={handleSubmit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Rename project</DialogTitle>
            <DialogDescription className="sr-only">Choose a new name for {project.name}.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="project-name">Name</Label>
            <Input id="project-name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} onFocus={(e) => e.target.select()} />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={!trimmed}>Rename</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function DeleteDialog({ project, onClose, onDelete }) {
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="font-['Space_Grotesk']">
        <DialogHeader>
          <DialogTitle className="break-words leading-snug">Delete "{project.name}"?</DialogTitle>
          <DialogDescription>Its template and fields will be removed from this browser. This cannot be undone.</DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button variant="destructive" onClick={onDelete}>Delete</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
