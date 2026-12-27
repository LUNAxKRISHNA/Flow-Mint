import { useEffect, useState } from "react"
import { runJob } from "./imagePool"

const WAIT = 200 // ms without a change before it is drawn again
const ORIGINAL_SIDE = 1600 // px, enough to look at

/** Run one job for `key`, and again when the key changes. Keeps the last result until the next is there. */
function useJob(kind, key, makeJob, wait) {
  const [state, setState] = useState({ key: null, result: null, url: null, failed: false })

  useEffect(() => {
    if (key === null) return
    const controller = new AbortController()
    const finish = (next) => setState((prev) => {
      if (prev.url) setTimeout(() => URL.revokeObjectURL(prev.url), 1000) // still on screen for a moment
      return { key, result: null, url: null, failed: false, ...next }
    })
    const timer = setTimeout(async () => {
      try {
        const result = await runJob(kind, makeJob(), controller.signal)
        finish({ result, url: URL.createObjectURL(result.blob) })
      } catch (err) {
        if (controller.signal.aborted) return
        console.error("Could not draw the preview:", err)
        finish({ failed: true })
      }
    }, wait)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
    // `key` stands for everything that the job uses
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return { ...state, isCurrent: state.key === key }
}

const objectIds = new WeakMap()
let lastId = 0
/** A number for an object that never changes, such as a prepared watermark. */
function idOf(object) {
  if (!object) return 0
  if (!objectIds.has(object)) objectIds.set(object, ++lastId)
  return objectIds.get(object)
}

/** What changes the picture. The name does not. */
const lookOf = ({ resize, width, height, percent, enlarge, shape, format, background, limit, quality, maxKb, mayShrink }) =>
  ({ resize, width, height, percent, enlarge, shape, format, background, limit, quality, maxKb, mayShrink })

/** The finished image, made by the same code as the export. */
export function useResult(item, settings, mark) {
  const look = lookOf(settings)
  const key = item && JSON.stringify([item.image.id, item.edit, look, idOf(mark)])
  return useJob("process", key ?? null, () => ({ image: item.image, edit: item.edit, settings: look, mark }), WAIT)
}

/** The image before any change except its direction. */
export function useOriginal(item) {
  const key = item && JSON.stringify([item.image.id, item.edit.turn])
  return useJob("original", key ?? null, () => ({ image: item.image, edit: item.edit, side: ORIGINAL_SIDE }), 0)
}
