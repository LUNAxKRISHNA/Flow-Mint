import { ExportError } from "@/shared/export/exportPages"
import { createZip } from "@/shared/export/zip"
import { download } from "@/shared/files/download"
import { formatSize } from "@/shared/files/formatSize"
import { runJobs } from "./imagePool"
import { nameImages } from "./names"

const MOST_BYTES = 2e9 // well inside the 4 GB that a ZIP can hold

/** What an export did, in words. */
export function describeResults(items, results) {
  const made = results.filter(({ blob }) => blob)
  const failed = results.length - made.length
  const over = made.filter(({ fits }) => !fits).length
  const before = items.reduce((sum, { image }, i) => sum + (results[i].blob ? image.file.size : 0), 0)
  const after = made.reduce((sum, { blob }) => sum + blob.size, 0)
  const saved = Math.round((1 - after / before) * 100)
  const notes = [`${formatSize(before)} before, ${formatSize(after)} now${saved > 0 ? `: ${saved}% smaller` : ""}.`]
  if (over) notes.push(`${over} ${over === 1 ? "image is" : "images are"} still larger than you asked for.`)
  if (failed) notes.push(`${failed} ${failed === 1 ? "image" : "images"} could not be made.`)
  if (over || failed) notes.push("The list of images shows which.")
  return notes.join(" ")
}

/**
 * Make every image, then download it, or a ZIP if there are several. For `run` of `useExport`.
 * An image that fails is left out, and the others are still made.
 *
 * @param {Object} options
 * @param {{ image: Object, edit: Object }[]} options.items
 * @returns {Promise<{ results: Object[], note: string }>} One result per item: what `processImage`
 *   gives, or an `error` for the user
 */
export async function exportBatch({ items, settings, mark, onProgress, signal }) {
  const results = new Array(items.length)
  let done = 0
  let bytes = 0
  await runJobs("process", items, {
    signal,
    jobOf: ({ image, edit }) => ({ image, edit, settings, mark }),
    onDone: ({ result, error }, i) => {
      if (error) console.error(`Could not make ${items[i].image.name}:`, error)
      results[i] = result ?? { error: "Could not be made. It may be too large for this browser." }
      bytes += result?.blob.size ?? 0
      if (bytes > MOST_BYTES) throw new ExportError("These images are over 2 GB together. Make them smaller, or export fewer at a time.")
      onProgress(++done)
    },
  })

  const made = results.flatMap((result, i) => (result.blob ? [{ ...result, name: items[i].image.name, extension: result.type }] : []))
  if (!made.length) throw new ExportError("None of the images could be made. Try a smaller size.")
  // Numbers count only the finished images, so there are no gaps
  const names = nameImages(made, settings)
  const files = made.map(({ blob }, i) => ({ name: names[i], blob }))
  const file = files.length === 1 ? files[0] : { name: "flowmint-images.zip", blob: await createZip(files, signal) }
  signal.throwIfAborted()
  download(file.blob, file.name)
  return { results, note: describeResults(items, results) }
}
