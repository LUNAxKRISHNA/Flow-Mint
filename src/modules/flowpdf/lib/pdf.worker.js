import { createZip } from "@/shared/export/zip"
import { uniqueFilename } from "@/shared/files/filenames"
import { isWorthIt } from "./compress"
import { SourceError } from "./source"
import { unlockPdf } from "./unlock"
import { writeParts } from "./writePages"
import { writePhoto } from "./writePhoto"
import { writeSheets } from "./writeSheets"

const toPdf = (bytes) => new Blob([bytes], { type: "application/pdf" })

/**
 * One PDF, or a ZIP if there are several parts. When compressing, `originals` says for each part which
 * file it equals, if nothing was changed in it. That file is used if the new one is hardly smaller,
 * because it still has its bookmarks and form fields.
 */
async function makeParts({ parts, names, pages, files, mark, password, compress, originals }, onProgress) {
  const taken = new Set()
  const written = []
  const sizes = []
  const isSplit = parts.length > 1
  await writeParts(parts, pages, files, (bytes, i) => {
    const original = files[originals?.[i]]?.blob
    const isKept = Boolean(original) && !isWorthIt(original.size, bytes.length)
    const blob = isKept ? original : toPdf(bytes)
    written.push({ name: uniqueFilename(`${names[i]}.pdf`, taken), blob })
    if (compress) sizes.push({ before: files[pages[parts[i][0]].file].blob.size, after: blob.size, isKept })
    if (isSplit) onProgress(i + 1)
  }, { mark, password, compress, onPage: isSplit ? undefined : onProgress })
  return { blob: isSplit ? await createZip(written) : written[0].blob, sizes }
}

async function work(job, onProgress) {
  if (job.unlock) return { blob: toPdf(await unlockPdf(job.unlock)) }
  if (job.photo) return { blob: toPdf(await writePhoto(job.photo)) }
  if (job.plan) return { blob: toPdf(await writeSheets(job.plan, job.pages, job.files, { ...job, onSheet: onProgress })) }
  return makeParts(job, onProgress)
}

// Runs apart from the page, so that the page keeps responding and an export can be stopped at once
self.onmessage = async ({ data: job }) => {
  try {
    self.postMessage(await work(job, (done) => self.postMessage({ done })))
  } catch (err) {
    const isForUser = err instanceof SourceError
    if (!isForUser) console.error(err)
    self.postMessage({ error: err.message, isForUser })
  }
}
