import { download } from "@/shared/files/download"
import { uniqueFilename } from "@/shared/files/filenames"
import { createZip } from "./zip"

/**
 * Make files one after the other, then download them as a ZIP.
 * For files that are not drawn as pixels; those use `exportPages`.
 *
 * @param {Object} options
 * @param {(index: number) => Blob | Promise<Blob>} options.makeFile
 * @param {(index: number) => string} options.nameOf - Filename without extension
 */
export async function exportFiles({ count, extension, makeFile, nameOf, onProgress, signal }) {
  const takenNames = new Set()
  const files = []
  for (let i = 0; i < count; i++) {
    signal?.throwIfAborted()
    files.push({ name: uniqueFilename(`${nameOf(i)}.${extension}`, takenNames), blob: await makeFile(i) })
    onProgress(i + 1)
    await new Promise((resolve) => setTimeout(resolve, 0)) // lets the page redraw
  }
  const zip = await createZip(files, signal)
  signal?.throwIfAborted()
  download(zip, `flowmint_bulk_${extension}_${Date.now()}.zip`)
}
