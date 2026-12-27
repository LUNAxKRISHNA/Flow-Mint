import { ENCODER_COUNT } from "@/shared/export/encoder"
import { JOBS } from "./jobs"

/** A worker, or the page itself in browsers whose workers cannot draw. */
function startWorker() {
  if (!globalThis.OffscreenCanvas) return { run: (kind, job) => JOBS[kind](job), close: () => {} }
  const worker = new Worker(new URL("./image.worker.js", import.meta.url), { type: "module" })
  return {
    run: (kind, job) => new Promise((resolve, reject) => {
      worker.onmessage = ({ data }) => (data.result ? resolve(data.result) : reject(new Error(data.error)))
      worker.onerror = (event) => reject(new Error(event.message || "The worker could not start"))
      worker.postMessage({ kind, job })
    }),
    close: () => worker.terminate(),
  }
}

/**
 * Do one job for every item, a few at a time.
 *
 * @param {keyof JOBS} kind
 * @param {Object[]} items
 * @param {Object} options
 * @param {(item: Object) => Object} options.jobOf
 * @param {(outcome: { result?: Object, error?: Error }, index: number) => void} options.onDone - Called
 *   for every item, in any order. If it throws, everything stops.
 * @param {AbortSignal} [options.signal] - Stops at once
 */
export async function runJobs(kind, items, { jobOf, onDone, signal }) {
  signal?.throwIfAborted()
  let next = 0
  const work = async (worker) => {
    while (next < items.length) {
      const i = next++
      let outcome
      try {
        outcome = { result: await worker.run(kind, jobOf(items[i])) }
      } catch (error) {
        outcome = { error }
      }
      signal?.throwIfAborted()
      onDone(outcome, i)
    }
  }
  const cancelled = new Promise((_, reject) => signal?.addEventListener("abort", () => reject(signal.reason), { once: true }))
  const workers = Array.from({ length: Math.min(ENCODER_COUNT, items.length) }, startWorker)
  try {
    await Promise.race([Promise.all(workers.map(work)), cancelled])
  } finally {
    next = items.length
    workers.forEach((worker) => worker.close())
  }
}

/** One job. Resolves with its result. */
export async function runJob(kind, job, signal) {
  let outcome
  await runJobs(kind, [job], { jobOf: (item) => item, onDone: (value) => { outcome = value }, signal })
  if (outcome.error) throw outcome.error
  return outcome.result
}
