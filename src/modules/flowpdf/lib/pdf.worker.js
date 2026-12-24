import { createZip } from "@/shared/export/zip"
import { uniqueFilename } from "@/shared/files/filenames"
import { SourceError } from "./source"
import { unlockPdf } from "./unlock"
import { writeParts } from "./writePages"
import { writePhoto } from "./writePhoto"
import { writeSheets } from "./writeSheets"

const toPdf = (bytes) => new Blob([bytes], { type: "application/pdf" })

/** One PDF, or a ZIP if there are several parts. */
async function makeParts({ parts, names, pages, files, mark, password }, onProgress) {
  const taken = new Set()
  const written = []
  const isSplit = parts.length > 1
  await writeParts(parts, pages, files, (bytes, i) => {
    written.push({ name: uniqueFilename(`${names[i]}.pdf`, taken), blob: toPdf(bytes) })
    if (isSplit) onProgress(i + 1)
  }, { mark, password, onPage: isSplit ? undefined : onProgress })
  return isSplit ? createZip(written) : written[0].blob
}

async function work(job, onProgress) {
  if (job.unlock) return toPdf(await unlockPdf(job.unlock))
  if (job.photo) return toPdf(await writePhoto(job.photo))
  if (job.plan) return toPdf(await writeSheets(job.plan, job.pages, job.files, { ...job, onSheet: onProgress }))
  return makeParts(job, onProgress)
}

// Runs apart from the page, so that the page keeps responding and an export can be stopped at once
self.onmessage = async ({ data: job }) => {
  try {
    self.postMessage({ blob: await work(job, (done) => self.postMessage({ done })) })
  } catch (err) {
    const isForUser = err instanceof SourceError
    if (!isForUser) console.error(err)
    self.postMessage({ error: err.message, isForUser })
  }
}
