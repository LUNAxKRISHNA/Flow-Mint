import { download } from "@/shared/files/download"
import { startPdfWorker } from "./pdfWorker"

/** Do an export in the background, then download the result. For `run` of `useExport`. */
export async function exportPdfs({ job, filename, onProgress, signal }) {
  signal.throwIfAborted()
  const worker = startPdfWorker()
  try {
    const cancelled = new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason), { once: true }))
    download(await Promise.race([worker.run(job, onProgress), cancelled]), filename)
  } finally {
    worker.close()
  }
}
