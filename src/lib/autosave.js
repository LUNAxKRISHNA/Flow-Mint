/**
 * Saves the latest change after a short pause. Saves never overlap: changes made
 * during one are written straight after it.
 *
 * @param {Object} options
 * @param {(data: any) => Promise<void>} options.save
 * @param {(status: "saving" | "saved" | "error", error?: Error) => void} options.onStatus
 * @param {number} [options.delay] pause in milliseconds
 */
export function createAutosaver({ save, onStatus, delay = 600 }) {
  let pending = null // { data } waiting to be written
  let running = null // promise of the save in progress
  let timer = null

  async function writePending() {
    let current
    try {
      while (pending) {
        current = pending
        pending = null
        await save(current.data)
      }
      running = null
      onStatus("saved")
    } catch (err) {
      pending ??= current // keep it so that it can be tried again
      running = null
      onStatus("error", err)
    }
  }

  /** Write anything waiting now. Resolves when nothing is being written. */
  function flush() {
    clearTimeout(timer)
    if (pending && !running) {
      onStatus("saving")
      running = writePending()
    }
    return running ?? Promise.resolve()
  }

  return {
    flush,
    /** Save `data` after the pause. */
    change(data) {
      pending = { data }
      onStatus("saving")
      clearTimeout(timer)
      timer = setTimeout(flush, delay)
    },
    /** Save `data` immediately. */
    saveNow(data) {
      pending = { data }
      return flush()
    },
    hasUnsaved: () => Boolean(pending || running),
  }
}
