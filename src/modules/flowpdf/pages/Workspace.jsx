import { useCallback, useEffect, useMemo, useReducer, useState } from "react"
import { useNavigate } from "react-router-dom"
import { ArrowLeft, Files, FileText, Images, LayoutGrid, LockKeyhole, Minimize2, PenLine, Play, Redo2, Scissors, Stamp, Undo2 } from "lucide-react"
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
import MarkPanel from "@/shared/watermark/MarkPanel"
import { useMark } from "@/shared/watermark/useMark"
import { chooseTask, DEFAULT_MARK } from "@/shared/watermark/watermark"
import CompressPanel from "../components/CompressPanel"
import EditPanel from "../components/EditPanel"
import ImagePanel from "../components/ImagePanel"
import LockPanel from "../components/LockPanel"
import MarkdownPanel from "../components/MarkdownPanel"
import PageEditor from "../components/PageEditor"
import PagePreview from "../components/PagePreview"
import PagesPanel from "../components/PagesPanel"
import SheetPanel from "../components/SheetPanel"
import SignatureDialog from "../components/SignatureDialog"
import SplitPanel from "../components/SplitPanel"
import UnlockForm from "../components/UnlockForm"
import { COMPRESS_LEVELS, DEFAULT_COMPRESS } from "../lib/compress"
import { exportImages } from "../lib/exportImages"
import { copyMarkdown, exportMarkdown } from "../lib/exportMarkdown"
import { exportPdfs } from "../lib/exportPdfs"
import { ACCEPT, readFiles, usage } from "../lib/files"
import { DEFAULT_IMAGES, IMAGE_TYPES } from "../lib/images"
import { changeItem, copyItem, newItem, placeItem, unplace } from "../lib/items"
import { lockError, NO_LOCK } from "../lib/lock"
import { DEFAULT_MARKDOWN } from "../lib/markdown"
import { movePage, pagesOf, turnPages } from "../lib/pages"
import { startPdfWorker } from "../lib/pdfWorker"
import { keepWork, keptWork } from "../lib/session"
import { DEFAULT_SETTINGS, planOverview, planSheets, seenSize } from "../lib/sheet"
import { DEFAULT_SPLIT, pagesByFile, partName, splitPages } from "../lib/split"
import { useDrawings } from "../lib/useDrawings"

const SAME_STEP = 1000 // ms; changes to one setting closer together than this are one undo step
const NEW_WORK = {
  files: [],
  history: startHistory({ pages: [], settings: { make: "merge", photoPage: "a4", ...DEFAULT_SETTINGS, ...DEFAULT_SPLIT, ...DEFAULT_IMAGES, ...DEFAULT_COMPRESS, ...DEFAULT_MARKDOWN, ...DEFAULT_MARK } }),
  exported: null,
  signature: null,
}

/** What the tool can do. `noun` is what an export makes. */
const TASKS = {
  merge: { title: "Merge PDFs", detail: "Join PDFs and photos into one PDF, in any order", icon: Files, noun: "page" },
  split: { title: "Split PDF", detail: "Turn pages or ranges into separate PDFs", icon: Scissors, noun: "file" },
  images: { title: "PDF to images", detail: "Save every page as a JPG or PNG", icon: Images, noun: "image" },
  compress: { title: "Compress PDF", detail: "Make files with photos or scans smaller", icon: Minimize2, noun: "file" },
  sheets: { title: "Multiple pages per sheet", detail: "Fit 2, 4, 6, or 9 pages on one sheet to print", icon: LayoutGrid, noun: "sheet" },
  password: { title: "Lock or unlock PDF", detail: "Add a password, or remove one you know", icon: LockKeyhole, noun: "file" },
  edit: { title: "Edit PDF", detail: "Add text, images, and your signature", icon: PenLine, noun: "file" },
  markdown: { title: "PDF to Markdown", detail: "Save the text for notes and AI tools", icon: FileText, noun: "file" },
  watermark: { title: "Add watermark", detail: "Put text or a logo on every page", icon: Stamp, noun: "file" },
}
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
  const [itemId, setItemId] = useState(null) // the selected one of what was added to a page
  const [editingId, setEditingId] = useState(null) // the text that is being typed on the page
  const [signature, setSignature] = useState(start.signature) // the last one, to use again
  const [isSigning, setIsSigning] = useState(false)
  const [panel, setPanel] = useState("pages") // on small screens, where one panel fits
  const { progress, run, cancel, close } = useExport()

  useEffect(() => {
    keepWork({ files, history, exported, signature }, pages.length > 0 && present !== exported)
  }, [files, history, exported, signature, pages, present])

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

  const handleTask = (value) => {
    changeSettings(chooseTask(settings, value))
    if (value === "edit") setPanel("settings")
  }

  const addFiles = async (list, isUnlocked = false) => {
    setBusy("Opening the files")
    setProblems([])
    let worker = null // started for the first photo, and used for all of them
    const writePhoto = async (photo) => (await (worker ??= startPdfWorker()).run({ photo })).blob
    const result = await readFiles(list, usage(files, pages), setBusy, { writePhoto })
    worker?.close()
    if (result.added.length) {
      setFiles((prev) => [...prev, ...result.added.map((file) => ({ ...file, isUnlocked }))])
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
      const { blob } = await worker.run({ unlock: { blob: file, password } })
      setLocked((prev) => prev.filter((other) => other !== file))
      await addFiles([new File([blob], file.name, { type: "application/pdf" })], true)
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

  // ── What to export ───────────────────────────────────────────────────
  const filesById = useMemo(() => new Map(files.map((file) => [file.id, file])), [files])
  const drawingOf = useDrawings(pages)
  const isMarkdown = make === "markdown" // only text, so nothing that was added
  const shownPages = useMemo(() => pages.map((page) => {
    const file = filesById.get(page.fileId)
    const index = file.isPhoto ? PHOTO_PAGES[settings.photoPage].index : page.index
    const { box, rotate } = file.pages[index]
    const shown = { ...page, index, box, rotation: (rotate + page.turn) % 360 }
    return { ...shown, items: isMarkdown ? [] : (page.items ?? []).map((item) => placeItem(item, shown, drawingOf(item))) }
  }), [pages, filesById, settings.photoPage, isMarkdown, drawingOf])
  const hasPhotos = useMemo(() => pages.some((page) => filesById.get(page.fileId).isPhoto), [pages, filesById])
  const readyMark = useMark(settings)
  const mark = isMarkdown ? null : readyMark
  const plan = useMemo(() => (make === "sheets" && shownPages.length ? planSheets(shownPages, settings) : null), [make, shownPages, settings])
  const splitResult = useMemo(() => splitPages(shownPages.length, settings), [shownPages.length, settings])

  const staysApart = ["edit", "markdown", "compress", "watermark", "password"].includes(make) // every file becomes its own PDF
  // The pages behind everything that an export makes: a sheet, a page, or a file
  const parts = useMemo(() => {
    if (make === "sheets") return plan?.sheets.map((places) => places.map(({ page }) => page)) ?? []
    if (make === "split") return splitResult.parts
    return staysApart ? pagesByFile(shownPages) : shownPages.map((_, i) => [i])
  }, [make, staysApart, plan, splitResult, shownPages])
  const partCount = parts.length
  // The preview goes through the same, but pages are edited one by one
  const isEdit = make === "edit"
  const views = useMemo(() => (isEdit ? shownPages.map((_, i) => [i]) : parts), [isEdit, shownPages, parts])
  const viewNoun = isEdit ? "page" : task.noun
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
  const isZip = (make === "split" || staysApart || isImages) && partCount > 1
  const nameOf = (page) => filesById.get(page.fileId).name.replace(/\.(pdf|jpe?g|png|webp|gif|bmp|avif|hei[cf])$/i, "")
  /** The pages of one file, for Markdown. */
  const textOf = (part) => ({ name: nameOf(pages[part[0]]), blob: filesById.get(pages[part[0]].fileId).blob, pages: part.map((i) => shownPages[i]) })
  const handleExport = () => {
    if (!partCount) return
    if (isMarkdown) {
      run(isZip ? partCount : pages.length, async (control) => {
        const note = await exportMarkdown({ files: parts.map(textOf), settings, zipName: `${nameOf(pages[0])}-markdown.zip`, ...control })
        setExported(present)
        return note
      })
      return
    }
    if (isImages) {
      const named = shownPages.map((page, i) => ({
        ...page,
        doc: filesById.get(page.fileId).doc,
        name: isZip ? partName(nameOf(page), [i], pages.length) : nameOf(page),
      }))
      run(partCount, async (control) => {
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
      pages: shownPages.map(({ fileId, index, box, rotation, items }) => ({ file: positions.get(fileId), index, box, rotation, items })),
      files: used.map((file) => ({ name: file.name, blob: file.blob, pageCount: file.pages.length })),
      mark,
      password: lock.isOn ? lock.password : undefined,
    }
    let filename = `${name}-${used.length > 1 ? "merged" : "edited"}.pdf`
    if (make === "sheets") {
      job.plan = plan
      filename = `${name}-sheets.pdf`
    } else {
      const ending = (page) => {
        if (make === "compress") return "compressed"
        if (make === "watermark") return mark ? "watermarked" : "edited"
        return lock.isOn ? "locked" : filesById.get(page.fileId).isUnlocked ? "unlocked" : "edited"
      }
      job.parts = make === "merge" ? [shownPages.map((_, i) => i)] : parts
      job.names = job.parts.map(([first, ...others]) => (staysApart
        ? `${nameOf(pages[first])}-${ending(pages[first])}`
        : partName(nameOf(pages[first]), [first, ...others], pages.length)))
      if (make === "compress") {
        job.compress = COMPRESS_LEVELS[settings.compressLevel]
        // Without other changes, the file itself is used if it is already small
        job.originals = parts.map((part) => {
          const file = filesById.get(pages[part[0]].fileId)
          const isWhole = part.length === file.pages.length && part.every((page, i) => pages[page].index === i && !pages[page].turn && !pages[page].items?.length)
          return isWhole && !file.isPhoto && !file.isLimited && !mark && !lock.isOn ? positions.get(file.id) : null
        })
      }
      if (make !== "merge") filename = isZip ? `${name}-${staysApart ? ending(pages[0]) : "split"}.zip` : `${job.names[0]}.pdf`
    }
    // A single file counts its pages, like a merge
    run((make === "split" || staysApart) && !isZip ? parts[0].length : partCount, async (control) => {
      const note = await exportPdfs({ job, filename, ...control })
      setExported(present)
      return note
    })
  }

  // The page buttons act on the selected page, so that has to be the one that is shown
  const handleStep = (number) => {
    setViewNumber(number)
    if (selectedId) setSelectedId(pages[number]?.id ?? null)
  }

  // ── What is added to a page ─────────────────────────────────────────
  const editedPage = isEdit ? shownPages[viewIndex] : undefined
  const editedItems = editedPage ? pages[viewIndex].items ?? [] : []
  const item = editedItems.find(({ id }) => id === itemId) ?? null

  const changeItems = (update, group) => changePages((prev) => prev.map((page) => (
    page.id === editedPage.id ? { ...page, items: update(page.items ?? []) } : page
  )), group)
  const updateItem = ({ id }, update, group) => changeItems((items) => items.map((other) => (other.id === id ? update(other) : other)), group)
  const handleItem = (changed, changes) => {
    updateItem(changed, (prev) => changeItem(prev, changes, editedPage, drawingOf), `${changed.id} ${Object.keys(changes).join()}`)
  }
  const addItem = (added) => {
    changeItems((items) => [...items, added])
    setItemId(added.id)
  }
  const handleAdd = (content) => {
    const added = newItem({ ...editedPage, items: editedItems }, content)
    addItem(added)
    if (added.kind === "text") setEditingId(added.id)
  }
  const removeItem = (removed) => changeItems((items) => items.filter(({ id }) => id !== removed.id))
  const handleText = (typed, text) => {
    setEditingId(null)
    if (!text.trim()) removeItem(typed)
    else if (text !== typed.text) handleItem(typed, { text })
  }
  const handleSigned = (image) => {
    setIsSigning(false)
    setSignature(image)
    handleAdd({ kind: "signature", image })
  }

  const selectedIndex = pages.findIndex((page) => page.id === selectedId)
  const removeSelected = () => handleRemove((page) => page.id === selectedId)
  useEditorShortcuts({
    isPaused: progress.isOpen || isSigning,
    onUndo: undo,
    onRedo: redo,
    ...(isEdit ? {
      hasSelection: item !== null, // the keys never change whole pages here
      onDelete: () => removeItem(item),
      onDuplicate: () => addItem(copyItem(item, editedPage)),
      onDeselect: () => setItemId(null),
      onNudge: (dx, dy) => {
        updateItem(item, (prev) => {
          const { x, y } = placeItem(prev, editedPage, drawingOf(prev))
          return { ...prev, ...unplace({ x: x + dx, y: y + dy }, editedPage) }
        }, `${item.id} nudge`)
      },
    } : {
      hasSelection: selectedIndex !== -1,
      onDelete: removeSelected,
      onDeselect: () => setSelectedId(null),
      onNudge: (dx, dy) => handleMove(selectedId, selectedIndex + dx + dy * 2), // two pages in a row
    }),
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
  if (!files.length) return <StartScreen make={make} busy={busy} notices={notices} onMake={handleTask} onFiles={addFiles} />

  // The one that the task is about goes first
  const markPanel = <MarkPanel settings={settings} note="It shows who a file belongs to, but someone with a PDF editor can still remove it." onChange={changeSettings} />
  const lockPanel = (
    <LockPanel
      lock={lock}
      error={lockTried ? lockError(lock) : null}
      isSplit={isZip}
      onChange={(changes) => {
        setLockTried(false)
        setLock((prev) => ({ ...prev, ...changes }))
      }}
    />
  )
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
          <Button disabled={!partCount} onClick={handleExport} className="h-9 rounded-sm px-3 font-bold sm:px-4">
            <Play /> Export<span className="hidden sm:inline">{partCount > 0 && ` ${plural(partCount, task.noun)}`}</span>
          </Button>
        </div>
      </header>

      <main className={`grid min-h-0 flex-1 ${isEdit ? "grid-rows-[50dvh_auto_minmax(0,1fr)]" : "grid-rows-[38dvh_auto_minmax(0,1fr)]"} md:grid-cols-[minmax(0,1fr)_320px] md:grid-rows-[auto_minmax(0,1fr)] lg:grid-cols-[320px_minmax(0,1fr)_320px] lg:grid-rows-1`}>
        <section aria-label="Preview" className="min-h-0 bg-muted system-grid md:row-span-2 lg:order-2 lg:row-span-1">
          {editedPage ? (
            <PageEditor
              key={editedPage.id}
              page={editedPage}
              items={editedItems}
              file={filesById.get(editedPage.fileId)}
              mark={mark}
              label={`Page ${viewIndex + 1}`}
              selectedId={itemId}
              editingId={editingId}
              onSelect={setItemId}
              onEdit={setEditingId}
              onMove={(moved, changes) => updateItem(moved, (prev) => ({ ...prev, ...changes }))}
              onText={handleText}
            >
              <RowStepper noun="page" rowIndex={viewIndex} rowCount={viewCount} onChange={handleStep} />
            </PageEditor>
          ) : <PagePreview
            view={view}
            pages={plan ? shownPages : overviewPages}
            filesById={filesById}
            mark={mark}
            isPaper={Boolean(plan)}
            label={`Preview of ${viewNoun} ${viewIndex + 1}`}
            message={pages.length ? splitResult.error : "Add a PDF or photo to see its pages."}
          >
            <RowStepper noun={viewNoun} rowIndex={viewIndex} rowCount={viewCount} onChange={setViewNumber} />
            {view?.hidden > 0 && <p className="w-full text-center text-xs text-foreground/70">and {plural(view.hidden, "more page")}</p>}
          </PagePreview>}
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
            <TaskChoice make={make} onMake={handleTask} />
          </div>
          {make === "merge" && <p className="p-4 text-xs leading-relaxed text-foreground/70">All pages in your list become one PDF, in the same order and at their own size.</p>}
          {editedPage && (
            <EditPanel
              item={item}
              pageWidth={seenSize(editedPage).w}
              onAdd={handleAdd}
              onSign={() => setIsSigning(true)}
              onChange={(changes) => handleItem(item, changes)}
              onCopy={() => addItem(copyItem(item, editedPage))}
              onRemove={() => removeItem(item)}
            />
          )}
          {isMarkdown && (
            <MarkdownPanel
              settings={settings}
              fileName={viewCount ? filesById.get(pages[views[viewIndex][0]].fileId).name : null}
              onChange={changeSettings}
              onCopy={() => copyMarkdown(textOf(views[viewIndex]), settings)}
            />
          )}
          {make === "compress" && <CompressPanel level={settings.compressLevel} onChange={changeSettings} />}
          {make === "watermark" && markPanel}
          {make === "password" && (
            <>
              {lockPanel}
              <p className="border-t border-foreground/15 p-4 text-xs leading-relaxed text-foreground/70">
                To <strong>unlock</strong> a PDF, add it, type its password, and export it without a new one.
              </p>
            </>
          )}
          {make === "split" && <SplitPanel split={settings} result={splitResult} onChange={changeSettings} />}
          {make === "sheets" && <SheetPanel settings={settings} onChange={changeSettings} />}
          {isImages && <ImagePanel settings={settings} page={shownPages[viewIndex]} onChange={changeSettings} />}
          {!isMarkdown && <div className="border-t border-foreground/15">
            {hasPhotos && (
              <Group title="Photos">
                <Choice label="Page size" options={PHOTO_PAGE_NAMES} value={settings.photoPage} onChange={(photoPage) => changeSettings({ photoPage })} />
              </Group>
            )}
            {make !== "watermark" && markPanel}
            {!isImages && make !== "password" && lockPanel}
          </div>}
        </aside>
      </main>

      {isSigning && <SignatureDialog last={signature} onDone={handleSigned} onClose={() => setIsSigning(false)} />}
      <GenerationProgress {...progress} format={{ short: isImages ? IMAGE_TYPES[settings.imageType].label : isMarkdown ? "MD" : "PDF" }} isPdf={!isZip && !isImages} result={isZip ? undefined : isImages ? "image" : isMarkdown ? "Markdown file" : undefined} onCancel={cancel} onClose={close} />
    </div>
  )
}

/** The same choice as on the start screen, small enough for the settings. */
function TaskChoice({ make, onMake }) {
  return (
    <div className="space-y-1.5">
      <span className="text-xs font-medium">What to do</span>
      <div role="group" aria-label="What to do" className="grid grid-cols-2 gap-2">
        {Object.entries(TASKS).map(([key, { title, icon: Icon }]) => (
          <button
            key={key}
            type="button"
            aria-pressed={make === key}
            onClick={() => onMake(key)}
            className="flex min-h-12 items-center gap-2 rounded-sm border border-foreground/30 bg-card px-2.5 py-2 text-left text-xs leading-tight last:odd:col-span-2 hover:border-foreground aria-pressed:border-foreground aria-pressed:bg-primary/25 aria-pressed:font-bold"
          >
            <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            {title}
          </button>
        ))}
      </div>
    </div>
  )
}

function StartScreen({ make, busy, notices, onMake, onFiles }) {
  return (
    <main className="min-h-screen system-grid pt-28 pb-16">
      <div className="mx-auto max-w-5xl px-6 md:px-12">
        <PageHeader label="03 — FlowPDF" title="Sort out" accent="your PDFs.">
          Choose what to do, then add your files. You can change this later.
        </PageHeader>
        <div role="group" aria-label="What to do" className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(TASKS).map(([key, { title, detail, icon: Icon }]) => (
            <button
              key={key}
              type="button"
              aria-pressed={make === key}
              onClick={() => onMake(key)}
              className="flex items-start gap-3 rounded-sm border border-foreground/25 bg-white p-4 text-left transition-colors last:odd:sm:col-span-2 last:odd:lg:col-span-1 hover:border-foreground aria-pressed:border-foreground aria-pressed:bg-primary/20"
            >
              <Icon className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>
                <span className="block font-bold tracking-tight">{title}</span>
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
