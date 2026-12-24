import { ExportError } from "@/shared/export/exportPages"
import { createZip } from "@/shared/export/zip"
import { download } from "@/shared/files/download"
import { uniqueFilename } from "@/shared/files/filenames"
import { openPdf } from "@/shared/pdf/pdfjs"
import { toMarkdown } from "./markdown"
import { readText, WITH_FONT_NAMES } from "./readText"

const NO_TEXT = "There is no text to save. These pages are probably scans or photos, and FlowPDF cannot read text from pictures."

/**
 * Turn one PDF into Markdown.
 * @param {{ blob: Blob, pages: { index: number, rotation: number }[] }} file - Its pages, in the chosen order
 * @param {typeof import("./markdown").DEFAULT_MARKDOWN} settings
 * @param {{ onPage?: () => void, signal?: AbortSignal }} [control]
 */
async function convert({ blob, pages }, settings, { onPage = () => {}, signal } = {}) {
  const doc = await openPdf(blob, WITH_FONT_NAMES)
  try {
    const texts = []
    for (const { index, rotation } of pages) {
      signal?.throwIfAborted()
      texts.push(await readText(await doc.getPage(index + 1), rotation))
      onPage()
    }
    return toMarkdown(texts, settings)
  } finally {
    doc.loadingTask.destroy()
  }
}

function describeEmpty(count) {
  if (!count) return undefined
  return `${count} ${count === 1 ? "page has" : "pages have"} no text, probably because ${count === 1 ? "it is a scan or photo. It is" : "they are scans or photos. They are"} marked in the file.`
}

/**
 * Save every PDF as a Markdown file, in a ZIP if there are several. For `run` of `useExport`.
 * @param {{ files: { name: string, blob: Blob, pages: Object[] }[], settings: Object, zipName: string }} options -
 *   `name` is the filename without its extension
 * @returns {Promise<string | undefined>} A note about pages without text
 */
export async function exportMarkdown({ files, settings, zipName, onProgress, signal }) {
  const taken = new Set()
  const written = []
  let done = 0
  let empty = 0
  for (const file of files) {
    const { markdown, emptyPages } = await convert(file, settings, { signal, onPage: () => { if (files.length === 1) onProgress(++done) } })
    written.push({ name: uniqueFilename(`${file.name}.md`, taken), blob: new Blob([markdown], { type: "text/markdown" }) })
    empty += emptyPages.length
    if (files.length > 1) onProgress(++done)
  }
  if (empty === files.reduce((sum, { pages }) => sum + pages.length, 0)) throw new ExportError(NO_TEXT)
  const result = written.length === 1 ? written[0] : { name: zipName, blob: await createZip(written, signal) }
  signal.throwIfAborted()
  download(result.blob, result.name)
  return describeEmpty(empty)
}

/** Copy the Markdown of one PDF. Resolves with a note for the user. */
export async function copyMarkdown(file, settings) {
  let result
  const text = convert(file, settings).then((converted) => {
    result = converted
    if (converted.emptyPages.length === file.pages.length) throw new ExportError(NO_TEXT)
    return new Blob([converted.markdown], { type: "text/plain" })
  })
  text.catch(() => {}) // reported below
  try {
    // Started at once with a promise, because Safari only allows copying right after the click
    await navigator.clipboard.write([new ClipboardItem({ "text/plain": text })])
  } catch (err) {
    await text // its own error says more
    throw new ExportError("Your browser did not allow copying. Export the file instead.", { cause: err })
  }
  return ["Copied.", describeEmpty(result.emptyPages.length)].filter(Boolean).join(" ")
}
