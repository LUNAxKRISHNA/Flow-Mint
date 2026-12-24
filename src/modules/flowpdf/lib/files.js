import { openPdf } from "@/shared/pdf/pdfjs"
import { isHeic, isPhoto, readPhoto } from "@/shared/images/photo"

/** For the file picker. HEIC is left out, so that iPhones offer their photos as JPG. */
export const ACCEPT = ".pdf,application/pdf,image/jpeg,image/png,image/webp"
export const MAX_FILES = 50
export const MAX_PAGES = 500
export const MAX_BYTES = 200 * 1024 ** 2

const PROBLEMS = {
  damaged: "is damaged, or is not a PDF or photo.",
  heic: "is a HEIC photo, which this browser cannot open. Save it as JPG first.",
  photo: "could not be read as a photo.",
  other: "could not be opened. Check your connection and try again.",
}

const LIMITS = [4, 8, 16] // the pdfjs flags for printing, changing, and copying

/** Whether a PDF opens for everyone, but asks programs not to print, change, or copy it. */
async function isLimited(doc) {
  const allowed = await doc.getPermissions()
  return allowed !== null && LIMITS.some((flag) => !allowed.has(flag))
}

/**
 * Open PDFs and photos, and read the size and direction of every page.
 * A file that cannot be used is left out and named in `problems`; the others are still added.
 * PDFs that need a password are returned as `locked`.
 *
 * @param {File[]} files
 * @param {{ files: number, pages: number, bytes: number }} used - What is already in use, for the limits
 * @param {(step: string) => void} [onStep]
 * @param {{ open?: (file: Blob) => Promise<Object>, writePhoto: (photo: Object) => Promise<Blob>, readPhoto?: Function }} tools
 * @returns {Promise<{ added: Object[], problems: string[], locked: File[] }>} Each file added has an
 *   `id`, `name`, `blob`, `doc` from pdfjs, and `pages`: the visible area as `box`
 *   [left, bottom, right, top], and `rotate`, how far the file itself turns the page clockwise.
 *   A photo becomes a PDF with `isPhoto`, whose pages are choices for the same photo.
 *   `isLimited` means that it asks programs not to print, change, or copy it.
 */
export async function readFiles(files, used, onStep = () => {}, { open = openPdf, readPhoto: read = readPhoto, writePhoto }) {
  const added = []
  const problems = []
  const locked = []
  const total = { ...used }

  for (const file of files) {
    const problem = (text) => problems.push(`“${file.name}” ${text}`)
    if (total.files >= MAX_FILES) { problem(`was left out. The limit is ${MAX_FILES} files.`); continue }
    if (total.bytes + file.size > MAX_BYTES) { problem("was left out. The limit is 200 MB for all files together."); continue }

    onStep(`Opening ${file.name}`)
    let doc
    const photo = isPhoto(file)
    try {
      const blob = photo ? await writePhoto(await read(file)) : file
      doc = await open(blob)
      const count = photo ? 1 : doc.numPages
      if (total.pages + count > MAX_PAGES) {
        problem(`was left out. It has ${count} ${count === 1 ? "page" : "pages"}, and the limit is ${MAX_PAGES} for all files together.`)
        doc.loadingTask.destroy()
        continue
      }
      const pages = await Promise.all(Array.from({ length: doc.numPages }, async (_, i) => {
        const { view, rotate } = await doc.getPage(i + 1)
        return { box: [...view], rotate }
      }))
      const limited = !photo && await isLimited(doc)
      added.push({ id: crypto.randomUUID(), name: file.name, blob, doc, pages, isPhoto: photo, isLimited: limited })
      total.files++
      total.pages += count
      total.bytes += blob.size
      if (limited) problem("limits printing, changing, or copying. The PDF you export will not.")
    } catch (err) {
      doc?.loadingTask.destroy()
      if (err.reason === "locked") locked.push(file)
      else problem(PROBLEMS[photo ? (isHeic(file) ? "heic" : "photo") : err.reason ?? "damaged"])
    }
  }
  return { added, problems, locked }
}

/** What the pages in use take up of the limits. */
export function usage(files, pages) {
  const ids = new Set(pages.map((page) => page.fileId))
  const inUse = files.filter((file) => ids.has(file.id))
  return { files: inUse.length, pages: pages.length, bytes: inUse.reduce((sum, file) => sum + file.blob.size, 0) }
}
