import { useState } from "react"
import { Link } from "react-router-dom"
import { Copy, FileImage, MoreVertical, Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { deleteProject, duplicateProject, renameProject } from "@/shared/storage/projects"

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" })
const dateTimeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" })

/**
 * Cards for saved projects, with rename, duplicate, and delete.
 * @param {Function} props.apply from `useProjects`
 * @param {Function} props.describe short text about a project, shown before the date
 * @param {boolean} props.compact small cards with the picture on the left
 */
export default function ProjectGrid({ projects, apply, describe, compact = false }) {
  const [dialog, setDialog] = useState(null) // { type: "rename" | "delete", project }
  const close = () => setDialog(null)
  const run = (change) => { close(); apply(change) }

  return (
    <>
      <ul className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 ${compact ? "gap-4" : "gap-6"}`}>
        {projects.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            detail={describe(project)}
            compact={compact}
            onRename={() => setDialog({ type: "rename", project })}
            onDuplicate={() => apply(() => duplicateProject(project.id))}
            onDelete={() => setDialog({ type: "delete", project })}
          />
        ))}
      </ul>
      {dialog?.type === "rename" && (
        <RenameDialog project={dialog.project} onClose={close} onRename={(name) => run(() => renameProject(dialog.project.id, name))} />
      )}
      {dialog?.type === "delete" && (
        <DeleteDialog project={dialog.project} onClose={close} onDelete={() => run(() => deleteProject(dialog.project.id))} />
      )}
    </>
  )
}

function ProjectCard({ project, detail, compact, onRename, onDuplicate, onDelete }) {
  return (
    <li className={`relative rounded-sm border border-foreground/20 bg-white transition-colors hover:border-foreground ${compact ? "flex" : ""}`}>
      <div className={`shrink-0 border-foreground/10 bg-muted flex items-center justify-center ${compact ? "w-20 sm:w-28 h-24 border-r p-2" : "h-44 border-b p-4"}`}>
        {project.thumbnail
          ? <img src={project.thumbnail} alt="" className="max-h-full max-w-full shadow-md" />
          : <FileImage className="h-8 w-8 text-foreground/65" />}
      </div>
      <div className={`flex min-w-0 flex-1 items-center gap-2 ${compact ? "pl-4 pr-2" : "p-4"}`}>
        <div className="min-w-0 flex-1">
          <h3 className="font-bold tracking-tight truncate" title={project.name}>
            {/* The link covers the whole card */}
            <Link to={`/${project.tool}/${project.id}`} className="after:absolute after:inset-0">{project.name}</Link>
          </h3>
          <p className="text-xs text-foreground/65 mt-1">
            {detail} · {compact ? dateFormat.format(project.updatedAt) : `Edited ${dateTimeFormat.format(project.updatedAt)}`}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative z-10 shrink-0" aria-label={`Actions for ${project.name}`}>
              <MoreVertical />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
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
      <DialogContent>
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
      <DialogContent>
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
