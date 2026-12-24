import { download } from "@/shared/files/download"
import { describeSizes } from "./compress"
import { startPdfWorker } from "./pdfWorker"

/**
 * Do an export in the background, then download the result. For `run` of `useExport`.
 * @returns {Promise<string | undefined>} What to tell the user about a compressed file
 */
export async function exportPdfs({ job, filename, onProgress, signal }) {
  signal.throwIfAborted()
  const worker = startPdfWorker()
  try {
    const cancelled = new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason), { once: true }))
    const { blob, sizes } = await Promise.race([worker.run(job, onProgress), cancelled])
    download(blob, filename)
    return job.compress ? describeSizes(sizes) : undefined
  } finally {
    worker.close()
  }
}
