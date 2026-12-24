import { useCallback, useEffect, useMemo, useReducer, useState } from "react"
import { historyReducer, startHistory } from "@/shared/editor/history"
import { usePageTitle } from "@/shared/page/usePageTitle"
import WarningNote from "@/shared/page/WarningNote"
import IconStudio from "../components/IconStudio"
import ImageStudio from "../components/ImageStudio"
import StartScreen from "../components/StartScreen"
import { addImages } from "../lib/addImages"
import { readLogo } from "../lib/drawIcons"
import { DEFAULT_ICONS } from "../lib/icons"
import { runJobs } from "../lib/imagePool"
import { NO_EDIT } from "../lib/plan"
import { keepWork, keptWork } from "../lib/session"
import { readRemembered, remember, startTask } from "../lib/settings"
import { TASKS } from "../lib/tasks"

const SAME_STEP = 1000 // ms; changes to one setting closer together than this are one undo step

const startWork = () => ({
  task: "resize",
  images: [], // also those that were removed, for undo
  history: startHistory({ entries: [], settings: startTask("resize", readRemembered()) }),
  exported: null, // the last export: what it was made from, and the results
  logo: null,
  icons: DEFAULT_ICONS,
  hasNewIcons: false,
})

export default function Workspace() {
  const [start] = useState(() => keptWork() ?? startWork())
  const [task, setTask] = useState(start.task)
  const [images, setImages] = useState(start.images)
  const [history, dispatch] = useReducer(historyReducer, start.history)
  const [exported, setExported] = useState(start.exported)
  const [logo, setLogo] = useState(start.logo)
  const [icons, setIcons] = useState(start.icons)
  const [hasNewIcons, setHasNewIcons] = useState(start.hasNewIcons) // not exported yet
  const [busy, setBusy] = useState(null) // what is happening to new files, or null
  const [problems, setProblems] = useState([])
  const { present } = history
  const { entries, settings } = present
  const isIcons = task === "icons"
  usePageTitle(isIcons ? "Make an icon set" : "Change images")

  useEffect(() => {
    const isUnfinished = (entries.length > 0 && present !== exported?.present) || hasNewIcons
    keepWork({ task, images, history, exported, logo, icons, hasNewIcons }, isUnfinished)
  }, [task, images, history, exported, logo, icons, hasNewIcons, entries, present])

  useEffect(() => { if (images.length) remember(settings) }, [images, settings])

  const change = useCallback((update, group = null) => {
    dispatch({ type: "change", update, group, within: SAME_STEP, time: Date.now() })
  }, [])
  const changeSettings = (changes) => change((prev) => ({ ...prev, settings: { ...prev.settings, ...changes } }), Object.keys(changes).join())
  const changeEdit = (id, update, group) => change((prev) => ({
    ...prev,
    entries: prev.entries.map((entry) => (entry.id === id ? { ...entry, edit: update(entry.edit) } : entry)),
  }), group && `${group} ${id}`)

  const items = useMemo(() => {
    const byId = new Map(images.map((image) => [image.id, image]))
    return entries.map(({ id, edit }) => ({ image: byId.get(id), edit }))
  }, [images, entries])

  const handleTask = (value) => {
    setProblems([])
    setTask(value)
    // Later, the settings belong to the images and stay as they are
    if (value !== "icons" && !images.length) dispatch({ type: "change", update: (prev) => ({ ...prev, settings: startTask(value, readRemembered()) }), group: "task" })
  }

  const handleImages = async (files) => {
    setBusy("Opening the images")
    setProblems([])
    try {
      const { added, problems: found } = await addImages(files, { count: entries.length, onStep: setBusy, runJobs })
      if (added.length) {
        setImages((prev) => [...prev, ...added])
        change((prev) => ({ ...prev, entries: [...prev.entries, ...added.map(({ id }) => ({ id, edit: NO_EDIT }))] }))
      }
      setProblems(found)
    } catch (err) {
      console.error("Could not open the images:", err)
      setProblems(["The images could not be opened. Reload the page and try again."])
    }
    setBusy(null)
  }

  const handleLogo = async ([file]) => {
    setBusy(`Opening ${file.name}`)
    setProblems([])
    try {
      setLogo(await readLogo(file))
      setHasNewIcons(true)
    } catch (err) {
      console.warn("Could not read the logo:", err)
      setProblems([`“${file.name}” could not be read. Use a PNG, JPG, WebP, or SVG file.`])
    }
    setBusy(null)
  }

  const notices = problems.length > 0 && (
    <WarningNote><ul className="max-h-60 space-y-1 overflow-y-auto break-words text-xs">{problems.map((text, i) => <li key={i}>{text}</li>)}</ul></WarningNote>
  )

  if (isIcons ? !logo : !images.length) {
    return <StartScreen task={task} busy={busy} notices={notices} onTask={handleTask} onFiles={isIcons ? handleLogo : handleImages} />
  }

  const switcher = <Switcher isIcons={isIcons} isDisabled={busy !== null} onChange={(toIcons) => handleTask(toIcons ? "icons" : "resize")} />
  if (isIcons) {
    return (
      <IconStudio
        logo={logo}
        settings={icons}
        busy={busy}
        notices={notices}
        switcher={switcher}
        onSettings={(changes) => { setIcons((prev) => ({ ...prev, ...changes })); setHasNewIcons(true) }}
        onLogo={handleLogo}
        onExported={() => setHasNewIcons(false)}
      />
    )
  }
  return (
    <ImageStudio
      task={task}
      items={items}
      settings={settings}
      history={{
        canUndo: history.past.length > 0,
        canRedo: history.future.length > 0,
        undo: () => dispatch({ type: "undo" }),
        redo: () => dispatch({ type: "redo" }),
      }}
      exported={exported?.present === present ? exported.results : null}
      busy={busy}
      notices={notices}
      switcher={switcher}
      onSettings={changeSettings}
      onEdit={changeEdit}
      onAdd={handleImages}
      onRemove={(matches) => change((prev) => ({ ...prev, entries: prev.entries.filter(({ id }) => !matches({ id })) }))}
      onExported={(results) => setExported({ present, results })}
    />
  )
}

function Switcher({ isIcons, isDisabled, onChange }) {
  const { title, icon: Icon } = TASKS.icons
  return (
    <div className="border-b border-foreground/15 p-4">
      <button
        type="button"
        disabled={isDisabled}
        onClick={() => onChange(!isIcons)}
        className="flex min-h-10 w-full items-center gap-2 rounded-sm border border-foreground/30 bg-card px-3 text-left text-xs hover:border-foreground disabled:opacity-50"
      >
        <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        {isIcons ? "Change many images instead" : `${title} instead`}
      </button>
    </div>
  )
}
