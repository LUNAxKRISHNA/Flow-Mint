import { ExportError } from "@/shared/export/exportPages"

/**
 * Start the background worker that writes PDFs. It does one job at a time.
 *
 * A job is `{ plan, pages, files }` for sheets, `{ parts, names, pages, files }` for whole pages,
 * `{ photo }`, or `{ unlock }`. Exports can also have a `mark` and a `password`.
 * Whole pages can have a `compress` level.
 */
export function startPdfWorker() {
  const worker = new Worker(new URL("./pdf.worker.js", import.meta.url), { type: "module" })
  return {
    /** @returns {Promise<{ blob: Blob, sizes?: Object[] }>} `sizes` is for `describeSizes`. Rejects with an `ExportError` if the message is for the user */
    run: (job, onProgress = () => {}) => new Promise((resolve, reject) => {
      worker.onerror = (event) => reject(new Error(event.message || "The worker could not start"))
      worker.onmessage = ({ data }) => {
        if (data.done) onProgress(data.done)
        else if (data.blob) resolve(data)
        else reject(data.isForUser ? new ExportError(data.error) : new Error(data.error))
      }
      worker.postMessage(job)
    }),
    close: () => worker.terminate(),
  }
}
