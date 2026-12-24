import { useCallback, useEffect, useMemo, useReducer, useState } from "react"
import { useNavigate } from "react-router-dom"
import { ArrowLeft, Files, Images, LayoutGrid, Play, Redo2, Scissors, Undo2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Choice, Group } from "@/shared/editor/controls"
import { historyReducer, startHistory } from "@/shared/editor/history"
import RowStepper from "@/shared/editor/RowStepper"
import { useEditorShortcuts } from "@/shared/editor/useEditorShortcuts"
import { ExportError } from "@/shared/export/exportPages"
import GenerationProgress from "@/shared/export/GenerationProgress"
import { useExport } from "@/shared/export/useExport"
import FileDrop from "@/shared/files/FileDrop"
import PageHeader from "@/shared/page/PageHeader"
import { usePageTitle } from "@/shared/page/usePageTitle"
import WarningNote from "@/shared/page/WarningNote"
import ImagePanel from "../components/ImagePanel"
import LockPanel from "../components/LockPanel"
import MarkPanel from "../components/MarkPanel"
import PagePreview from "../components/PagePreview"
import PagesPanel from "../components/PagesPanel"
import SheetPanel from "../components/SheetPanel"
import SplitPanel from "../components/SplitPanel"
import UnlockForm from "../components/UnlockForm"
import { exportImages } from "../lib/exportImages"
import { exportPdfs } from "../lib/exportPdfs"
import { ACCEPT, readFiles, usage } from "../lib/files"
import { DEFAULT_IMAGES, IMAGE_TYPES } from "../lib/images"
import { lockError, NO_LOCK } from "../lib/lock"
import { movePage, pagesOf, turnPages } from "../lib/pages"
import { startPdfWorker } from "../lib/pdfWorker"
import { keepWork, keptWork } from "../lib/session"
import { DEFAULT_SETTINGS, planOverview, planSheets } from "../lib/sheet"
import { DEFAULT_SPLIT, partName, splitPages } from "../lib/split"
import { useMark } from "../lib/useMark"
import { DEFAULT_MARK } from "../lib/watermark"

const SAME_STEP = 1000 // ms; changes to one setting closer together than this are one undo step
const NEW_WORK = {
  files: [],
  history: startHistory({ pages: [], settings: { make: "merge", photoPage: "a4", ...DEFAULT_SETTINGS, ...DEFAULT_SPLIT, ...DEFAULT_IMAGES, ...DEFAULT_MARK } }),
  exported: null,
}

/** What the tool can make. `noun` is what the preview goes through. */
const TASKS = {
  merge: { label: "Merge", title: "Merge PDFs", detail: "Join PDFs and photos into one PDF, in any order", icon: Files, noun: "page" },
  split: { label: "Split", title: "Split a PDF", detail: "Make several PDFs from the pages", icon: Scissors, noun: "file" },
  sheets: { label: "Print sheets", short: "Sheets", title: "Print sheets", detail: "Put several pages on each sheet of paper", icon: LayoutGrid, noun: "sheet" },
  images: { label: "Images", title: "PDF to images", detail: "Save every page as a PNG or JPG", icon: Images, noun: "image" },
}
const TASK_NAMES = Object.fromEntries(Object.entries(TASKS).map(([key, { label, short }]) => [key, short ?? label]))
/** `index` is the page in the PDF that `writePhoto` makes. */
const PHOTO_PAGES = { a4: { label: "A4", index: 0 }, own: { label: "Shape of the photo", index: 1 } }
const PHOTO_PAGE_NAMES = Object.fromEntries(Object.entries(PHOTO_PAGES).map(([key, { label }]) => [key, label]))
const plural = (count, noun) => `${count} ${noun}${count === 1 ? "" : "s"}`

export default function Workspace() {
  const navigate = useNavigate()
  const [start] = useState(() => keptWork() ?? NEW_WORK)
  const [files, setFiles] = useState(start.files) // also those without pages left, for undo
  const [history, dispatch] = useReducer(historyReducer, start.history)
  const [exported, setExported] = useState(start.exported) // what the last download contained
  const { present } = history
  const { pages, settings } = present
  const { make } = settings
  const task = TASKS[make]
  usePageTitle(task.title)
  const [busy, setBusy] = useState(null) // what is happening to new files, or null
  const [problems, setProblems] = useState([])
  const [locked, setLocked] = useState([]) // PDFs that wait for their password
  const [lock, setLock] = useState(NO_LOCK) // not kept with the work, because it holds a password
  const [lockTried, setLockTried] = useState(false)
  const [selectedId, setSelectedId] = useState(null)
  const [viewNumber, setViewNumber] = useState(0)
  const [panel, setPanel] = useState("pages") // on small screens, where one panel fits
  const { progress, run, cancel, close } = useExport()

  useEffect(() => {
    keepWork({ files, history, exported }, pages.length > 0 && present !== exported)
  }, [files, history, exported, pages, present])

  const change = useCallback((update, group = null) => {
    dispatch({ type: "change", update, group, within: SAME_STEP, time: Date.now() })
  }, [])
  const changePages = useCallback((update, group) => {
    change((prev) => {
      const next = update(prev.pages)
      return next === prev.pages ? prev : { ...prev, pages: next }
    }, group)
  }, [change])
  const changeSettings = (changes) => change((prev) => ({ ...prev, settings: { ...prev.settings, ...changes } }), Object.keys(changes).join())
  const undo = () => dispatch({ type: "undo" })
  const redo = () => dispatch({ type: "redo" })

  const addFiles = async (list) => {
    setBusy("Opening the files")
    setProblems([])
    let worker = null // started for the first photo, and used for all of them
    const writePhoto = (photo) => (worker ??= startPdfWorker()).run({ photo })
    const result = await readFiles(list, usage(files, pages), setBusy, { writePhoto })
    worker?.close()
    if (result.added.length) {
      setFiles((prev) => [...prev, ...result.added])
      changePages((prev) => [...prev, ...result.added.flatMap(pagesOf)])
    }
    setProblems(result.problems)
    setLocked((prev) => [...prev, ...result.locked])
    setBusy(null)
  }

  /** Add an unlocked copy of a file. From then on, only the copy is used. */
  const handleUnlock = async (file, password) => {
    setBusy(`Unlocking ${file.name}`)
    const worker = startPdfWorker()
    try {
      const blob = await worker.run({ unlock: { blob: file, password } })
      setLocked((prev) => prev.filter((other) => other !== file))
      await addFiles([new File([blob], file.name, { type: "application/pdf" })])
      return null
    } catch (err) {
      return err instanceof ExportError ? err.message : "This file could not be unlocked. Try again."
    } finally {
      worker.close()
      setBusy(null)
    }
  }

  /** `isGap` means that `to` counts the gaps between pages, which shift once the page is taken out. */
  const handleMove = useCallback((id, to, isGap = false) => {
    changePages((prev) => movePage(prev, id, isGap && prev.findIndex((page) => page.id === id) < to ? to - 1 : to))
  }, [changePages])
  const handleTurn = (matches) => changePages((prev) => turnPages(prev, matches))
  const handleRemove = (matches) => {
    // Select the page that takes the place of the removed one
    const index = pages.findIndex((page) => page.id === selectedId)
    if (index !== -1 && matches(pages[index])) setSelectedId((pages.slice(index).find((page) => !matches(page)) ?? pages.findLast((page) => !matches(page)))?.id ?? null)
    changePages((prev) => prev.filter((page) => !matches(page)))
  }

  // ── What to make ─────────────────────────────────────────────────────
  const filesById = useMemo(() => new Map(files.map((file) => [file.id, file])), [files])
  const shownPages = useMemo(() => pages.map((page) => {
    const file = filesById.get(page.fileId)
    const index = file.isPhoto ? PHOTO_PAGES[settings.photoPage].index : page.index
    const { box, rotate } = file.pages[index]
    return { ...page, index, box, rotation: (rotate + page.turn) % 360 }
  }), [pages, filesById, settings.photoPage])
  const hasPhotos = useMemo(() => pages.some((page) => filesById.get(page.fileId).isPhoto), [pages, filesById])
  const mark = useMark(settings)
  const plan = useMemo(() => (make === "sheets" && shownPages.length ? planSheets(shownPages, settings) : null), [make, shownPages, settings])
  const splitResult = useMemo(() => splitPages(shownPages.length, settings), [shownPages.length, settings])

  // The pages behind every step of the preview: a sheet, a page, or a file
  const views = useMemo(() => {
    if (make === "sheets") return plan?.sheets.map((places) => places.map(({ page }) => page)) ?? []
    return make === "split" ? splitResult.parts : shownPages.map((_, i) => [i])
  }, [make, plan, splitResult, shownPages])
  const viewCount = views.length
  const viewIndex = Math.min(viewNumber, Math.max(0, viewCount - 1))
  const overviewPages = useMemo(() => (make === "sheets" ? [] : (views[viewIndex] ?? []).map((i) => shownPages[i])), [make, views, viewIndex, shownPages])
  const view = useMemo(() => {
    if (plan) return { w: plan.w, h: plan.h, places: plan.sheets[viewIndex], cuts: plan.cuts }
    return overviewPages.length ? planOverview(overviewPages) : null
  }, [plan, viewIndex, overviewPages])

  const handleSelect = useCallback((id) => {
    setSelectedId((prev) => (prev === id ? null : id))
    const index = pages.findIndex((page) => page.id === id)
    const found = views.findIndex((part) => part.includes(index))
    if (found !== -1) setViewNumber(found)
  }, [pages, views])

  const isImages = make === "images"
  const isZip = (make === "split" || isImages) && viewCount > 1
  const nameOf = (page) => filesById.get(page.fileId).name.replace(/\.(pdf|jpe?g|png|webp|gif|bmp|avif|hei[cf])$/i, "")
  const handleExport = () => {
    if (!viewCount) return
    if (isImages) {
      const named = shownPages.map((page, i) => ({
        ...page,
        doc: filesById.get(page.fileId).doc,
        name: isZip ? partName(nameOf(page), [i], pages.length) : nameOf(page),
      }))
      run(viewCount, async (control) => {
        const look = { type: settings.imageType, dpi: settings.imageDpi, mark }
        await exportImages({ pages: named, look, zipName: `${nameOf(pages[0])}-images.zip`, ...control })
        setExported(present)
      })
      return
    }
    if (lockError(lock)) {
      setLockTried(true)
      setPanel("settings")
      return
    }
    const used = files.filter((file) => pages.some((page) => page.fileId === file.id))
    const positions = new Map(used.map((file, i) => [file.id, i]))
    const name = nameOf(pages[0])
    const job = {
      pages: shownPages.map(({ fileId, index, box, rotation }) => ({ file: positions.get(fileId), index, box, rotation })),
      files: used.map((file) => ({ name: file.name, blob: file.blob, pageCount: file.pages.length })),
      mark,
      password: lock.isOn ? lock.password : undefined,
    }
    let filename = `${name}-${used.length > 1 ? "merged" : "edited"}.pdf`
    if (make === "sheets") {
      job.plan = plan
      filename = `${name}-sheets.pdf`
    } else {
      job.parts = make === "split" ? views : [shownPages.map((_, i) => i)]
      job.names = job.parts.map((part) => partName(nameOf(pages[part[0]]), part, pages.length))
      if (make === "split") filename = isZip ? `${name}-split.zip` : `${job.names[0]}.pdf`
    }
    // A single file from a split counts its pages, like a merge
    run(make === "split" && !isZip ? views[0].length : viewCount, async (control) => {
      await exportPdfs({ job, filename, ...control })
      setExported(present)
    })
  }

  const selectedIndex = pages.findIndex((page) => page.id === selectedId)
  const removeSelected = () => handleRemove((page) => page.id === selectedId)
  useEditorShortcuts({
    isPaused: progress.isOpen,
    hasSelection: selectedIndex !== -1,
    onUndo: undo,
    onRedo: redo,
    onDelete: removeSelected,
    onDeselect: () => setSelectedId(null),
    onNudge: (dx, dy) => handleMove(selectedId, selectedIndex + dx + dy * 2), // two pages in a row
  })

  const notices = (locked.length > 0 || problems.length > 0) && (
    <div className="space-y-3">
      {locked.map((file, i) => (
        <UnlockForm
          key={`${file.name} ${file.size} ${file.lastModified} ${i}`}
          file={file}
          isFirst={i === 0}
          isBusy={busy !== null}
          onUnlock={(password) => handleUnlock(file, password)}
          onSkip={() => setLocked((prev) => prev.filter((other) => other !== file))}
        />
      ))}
      {problems.length > 0 && <WarningNote><ul className="space-y-1 break-words text-xs">{problems.map((text) => <li key={text}>{text}</li>)}</ul></WarningNote>}
    </div>
  )
  if (!files.length) return <StartScreen make={make} busy={busy} notices={notices} onMake={(value) => changeSettings({ make: value })} onFiles={addFiles} />

  const undoButtons = (
    <>
      <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Undo" disabled={!history.past.length} onClick={undo}><Undo2 /></Button>
      <Button variant="ghost" size="icon" className="h-9 w-9" aria-label="Redo" disabled={!history.future.length} onClick={redo}><Redo2 /></Button>
    </>
  )
  const panelClass = (id) => `${panel === id ? "block" : "hidden"} lg:block min-h-0 overflow-y-auto bg-background`

  return (
    <div className="h-dvh w-full flex flex-col bg-background pt-16">
      <header className="relative z-50 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border bg-card/50 px-2 sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <Button variant="ghost" size="icon" className="shrink-0" aria-label="Back to all tools" onClick={() => navigate("/tools")}><ArrowLeft /></Button>
          <div className="h-4 w-px shrink-0 bg-border sm:mx-1" />
          <div className="min-w-0">
            <h1 className="truncate text-sm font-medium leading-tight">{task.title}</h1>
            <p className="truncate text-[11px] leading-tight text-foreground/65">Not saved<span className="hidden sm:inline">. Export before you close the tab</span></p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {undoButtons}
          <Button disabled={!viewCount} onClick={handleExport} className="h-9 rounded-sm px-3 font-bold sm:px-4">
            <Play /> Export<span className="hidden sm:inline">{viewCount > 0 && ` ${plural(viewCount, task.noun)}`}</span>
          </Button>
        </div>
      </header>

      <main className="grid min-h-0 flex-1 grid-rows-[38dvh_auto_minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_320px] md:grid-rows-[auto_minmax(0,1fr)] lg:grid-cols-[320px_minmax(0,1fr)_320px] lg:grid-rows-1">
        <section aria-label="Preview" className="min-h-0 bg-muted system-grid md:row-span-2 lg:order-2 lg:row-span-1">
          <PagePreview
            view={view}
            pages={plan ? shownPages : overviewPages}
            filesById={filesById}
            mark={mark}
            isPaper={Boolean(plan)}
            label={`Preview of ${task.noun} ${viewIndex + 1}`}
            message={pages.length ? splitResult.error : "Add a PDF or photo to see its pages."}
          >
            <RowStepper noun={task.noun} rowIndex={viewIndex} rowCount={viewCount} onChange={setViewNumber} />
            {view?.hidden > 0 && <p className="w-full text-center text-xs text-foreground/70">and {plural(view.hidden, "more page")}</p>}
          </PagePreview>
        </section>

        <div role="group" aria-label="Settings to show" className="flex border-y border-foreground/20 bg-card md:border-l md:border-t-0 lg:hidden">
          {[["pages", "Pages"], ["settings", "Settings"]].map(([id, label]) => (
            <button key={id} type="button" aria-pressed={panel === id} onClick={() => setPanel(id)} className="h-11 flex-1 border-b-2 border-transparent text-sm aria-pressed:border-foreground aria-pressed:font-bold">
              {label}
            </button>
          ))}
        </div>

        <aside aria-label="Pages" className={`${panelClass("pages")} md:border-l lg:order-1 lg:border-l-0 lg:border-r border-foreground/20`}>
          <PagesPanel
            files={files}
            filesById={filesById}
            pages={shownPages}
            selectedId={selectedId}
            busy={busy}
            notices={notices}
            onAdd={addFiles}
            onSelect={handleSelect}
            onMove={handleMove}
            onTurn={handleTurn}
            onRemove={handleRemove}
          />
        </aside>

        <aside aria-label="Settings" className={`${panelClass("settings")} md:border-l lg:order-3 border-foreground/20`}>
          <div className="border-b border-foreground/15 p-4">
            <Choice label="Make" options={TASK_NAMES} value={make} onChange={(value) => changeSettings({ make: value })} />
          </div>
          {make === "merge" && <p className="p-4 text-xs leading-relaxed text-foreground/70">All pages in your list become one PDF, in the same order and at their own size.</p>}
          {make === "split" && <SplitPanel split={settings} result={splitResult} onChange={changeSettings} />}
          {make === "sheets" && <SheetPanel settings={settings} onChange={changeSettings} />}
          {isImages && <ImagePanel settings={settings} page={shownPages[viewIndex]} onChange={changeSettings} />}
          <div className="border-t border-foreground/15">
            {hasPhotos && (
              <Group title="Photos">
                <Choice label="Page size" options={PHOTO_PAGE_NAMES} value={settings.photoPage} onChange={(photoPage) => changeSettings({ photoPage })} />
              </Group>
            )}
            <MarkPanel settings={settings} onChange={changeSettings} />
            {!isImages && <LockPanel lock={lock} error={lockTried ? lockError(lock) : null} isSplit={isZip} onChange={(changes) => { setLockTried(false); setLock((prev) => ({ ...prev, ...changes })) }} />}
          </div>
        </aside>
      </main>

      <GenerationProgress {...progress} format={{ short: isImages ? IMAGE_TYPES[settings.imageType].label : "PDF" }} isPdf={!isZip && !isImages} result={isImages && !isZip ? "image" : undefined} onCancel={cancel} onClose={close} />
    </div>
  )
}

function StartScreen({ make, busy, notices, onMake, onFiles }) {
  return (
    <main className="min-h-screen system-grid pt-28 pb-16">
      <div className="mx-auto max-w-5xl px-6 md:px-12">
        <PageHeader label="03 — FlowPDF" title="Sort out" accent="your PDFs.">
          Choose what to make, then add your files. You can change this later, and add a watermark or password.
        </PageHeader>
        <div role="group" aria-label="What to make" className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(TASKS).map(([key, { label, detail, icon: Icon }]) => (
            <button
              key={key}
              type="button"
              aria-pressed={make === key}
              onClick={() => onMake(key)}
              className="flex items-start gap-3 rounded-sm border border-foreground/25 bg-white p-4 text-left transition-colors hover:border-foreground aria-pressed:border-foreground aria-pressed:bg-primary/20"
            >
              <Icon className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>
                <span className="block font-bold tracking-tight">{label}</span>
                <span className="mt-0.5 block text-sm leading-snug text-foreground/70">{detail}</span>
              </span>
            </button>
          ))}
        </div>
        <FileDrop
          className="relative corner-marks mt-3 min-h-[220px]"
          accept={ACCEPT}
          title="Drop PDFs or photos here, or click to browse"
          hint="Up to 50 files, 500 pages, and 200 MB. They stay on this device."
          busy={busy}
          onFiles={onFiles}
        />
        {notices && <div className="mx-auto mt-4 max-w-xl">{notices}</div>}
      </div>
    </main>
  )
}
