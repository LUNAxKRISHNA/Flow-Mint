import { safeText, uniqueFilename } from "@/shared/files/filenames"

/** Most files in one mailing, and their size together. */
export const MAX_FILES = 1000
const MAX_ZIP_BYTES = 1e9

const TYPES = {
  pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", svg: "image/svg+xml",
  txt: "text/plain", csv: "text/csv", ics: "text/calendar",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}
const extensionOf = (name) => (name.includes(".") ? name.slice(name.lastIndexOf(".") + 1).toLowerCase() : "")
const stemOf = (name) => (name.includes(".") ? name.slice(0, name.lastIndexOf(".")) : name)

/** Take the files out of a ZIP, without its folders and the hidden files that computers add. */
async function unpack(zip) {
  if (zip.size > MAX_ZIP_BYTES) throw new Error("too large")
  const { unzip } = await import("fflate")
  const bytes = new Uint8Array(await zip.arrayBuffer())
  let total = 0
  const entries = await new Promise((resolve, reject) => {
    unzip(bytes, {
      filter: ({ name, originalSize }) => {
        const base = name.split("/").at(-1)
        if (!base || base.startsWith(".") || name.startsWith("__MACOSX/")) return false
        total += originalSize
        return total <= MAX_ZIP_BYTES
      },
    }, (err, result) => (err ? reject(err) : resolve(result)))
  })
  if (total > MAX_ZIP_BYTES) throw new Error("too large")
  return Object.entries(entries).map(([path, data]) => {
    const name = path.split("/").at(-1)
    return { name, blob: new Blob([data], { type: TYPES[extensionOf(name)] ?? "" }) }
  })
}

/**
 * Add files, with ZIP files opened. A file with a name that is already there replaces it.
 * @param {{ name: string, blob: Blob }[]} current
 * @param {File[]} chosen
 * @returns {Promise<{ files: { name: string, blob: Blob }[], error: string | null }>}
 */
export async function addFiles(current, chosen) {
  const byName = new Map(current.map((file) => [file.name.toLowerCase(), file]))
  let error = null
  for (const file of chosen) {
    let added = [{ name: file.name, blob: file }]
    if (extensionOf(file.name) === "zip") {
      try {
        added = await unpack(file)
      } catch (err) {
        console.error("Could not open ZIP:", err)
        error = `${file.name} could not be opened. It may be damaged, locked, or over 1 GB. Unzip it, then add the files.`
        continue
      }
    }
    for (const each of added) byName.set(each.name.toLowerCase(), each)
  }
  if (byName.size > MAX_FILES) return { files: current, error: `A mailing can have up to ${MAX_FILES} files. Nothing was added.` }
  return { files: [...byName.values()], error }
}

/**
 * Find the file of each row. The cell holds the filename, or the text that it was made from: FlowGen
 * names files after a column, and numbers repeated names in the order of the rows.
 * Two files that fit equally well are not used, because a wrong guess would go to the wrong person.
 *
 * @param {Object[]} rows
 * @param {string | null} header
 * @param {{ name: string, blob: Blob }[]} files
 * @returns {{ matches: ({ name: string, blob: Blob } | null)[], numbered: number }} `numbered` counts rows matched by order
 */
export function matchFiles(rows, header, files) {
  const byName = new Map(files.map((file) => [file.name.toLowerCase(), file]))
  const byStem = new Map()
  for (const file of files) {
    const key = safeText(stemOf(file.name)).toLowerCase()
    byStem.set(key, byStem.has(key) ? null : file)
  }

  const taken = new Set()
  let numbered = 0
  const matches = rows.map((row) => {
    const text = String((header && row[header]) || "").trim()
    if (!text) return null
    const exact = byName.get(text.toLowerCase())
    if (exact) return exact

    const plain = safeText(text)
    const short = [...plain].slice(0, 64).join("") // as in `rowFilename`
    const expected = stemOf(uniqueFilename(`${short}.x`, taken)).toLowerCase()
    const isFirst = expected === short.toLowerCase()
    const file = byStem.get(expected) ?? (isFirst ? byStem.get(plain.toLowerCase()) : null) ?? null
    if (file && !isFirst) numbered++
    return file
  })
  return { matches, numbered }
}
