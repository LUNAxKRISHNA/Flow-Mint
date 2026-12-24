import { useCallback, useSyncExternalStore } from "react"

const LONGEST_SIDE = 800 // px
const AT_ONCE = 2 // pages drawn at the same time

const pictures = new Map() // "<file id>/<page>" → { url, failed, watchers }
const queue = []
let running = 0

/** Draw a page as it will be printed, so with filled-in fields but without hidden notes. */
async function drawPage(doc, index) {
  const page = await doc.getPage(index + 1)
  const { width, height } = page.getViewport({ scale: 1 })
  const viewport = page.getViewport({ scale: LONGEST_SIDE / Math.max(width, height) })
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(viewport.width))
  canvas.height = Math.max(1, Math.round(viewport.height))
  await page.render({ canvas, viewport, intent: "print" }).promise
  page.cleanup()
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85))
  if (!blob) throw new Error("Could not make a picture of the page")
  return URL.createObjectURL(blob)
}

async function drawNext() {
  const job = queue.shift()
  if (!job) return
  const { key, doc, index, picture } = job
  if (!picture.watchers.size) { // scrolled away before its turn
    pictures.delete(key)
    return drawNext()
  }
  running++
  try {
    picture.url = await drawPage(doc, index)
  } catch (err) {
    console.error("Could not draw page:", err)
    picture.failed = true
  }
  running--
  picture.watchers.forEach((notify) => notify())
  drawNext()
}

function watch(file, index, notify) {
  const key = `${file.id}/${index}`
  let picture = pictures.get(key)
  if (!picture) {
    picture = { url: null, failed: false, watchers: new Set() }
    pictures.set(key, picture)
    queue.push({ key, doc: file.doc, index, picture })
  }
  picture.watchers.add(notify)
  if (running < AT_ONCE) drawNext()
  return () => picture.watchers.delete(notify)
}

/**
 * A picture of one page, drawn when `isNeeded`, and then kept.
 * @returns {{ url: string | null, failed: boolean }}
 */
export function usePicture(file, index, isNeeded = true) {
  const key = `${file.id}/${index}`
  const subscribe = useCallback((notify) => (isNeeded ? watch(file, index, notify) : () => {}), [file, index, isNeeded])
  const url = useSyncExternalStore(subscribe, () => pictures.get(key)?.url ?? null)
  const failed = useSyncExternalStore(subscribe, () => pictures.get(key)?.failed ?? false)
  return { url, failed }
}
