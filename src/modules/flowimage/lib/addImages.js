import { kindOf } from "./types"

/** For the file picker. HEIC is left out, so that iPhones offer their photos as JPG. */
export const ACCEPT = "image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp"
export const MAX_IMAGES = 200
export const MAX_BYTES = 25e6 // for one image

/**
 * Sort out which files can be added.
 * @param {File[]} files
 * @param {number} count - How many images there are already
 * @returns {{ usable: File[], problems: string[] }}
 */
export function checkFiles(files, count) {
  const usable = []
  const problems = []
  let left = 0
  for (const file of files) {
    const problem = (text) => problems.push(`“${file.name}” ${text}`)
    const kind = kindOf(file)
    if (!kind) problem("is not an image.")
    else if (kind === "svg") problem("is an SVG, which works only for an icon set.")
    else if (file.size > MAX_BYTES) problem("was left out. The limit is 25 MB for each image.")
    else if (count + usable.length >= MAX_IMAGES) left++
    else usable.push(file)
  }
  if (left) problems.push(`${left} ${left === 1 ? "image was" : "images were"} left out. The limit is ${MAX_IMAGES} at a time.`)
  return { usable, problems }
}

/**
 * Read files as images. One that cannot be used is named in `problems`; the others are still added.
 * @param {File[]} files
 * @param {{ count: number, onStep: (step: string) => void, runJobs: Function }} options
 * @returns {Promise<{ added: Object[], problems: string[] }>} Each image has an `id`, `file`, `name`,
 *   `kind`, `w`, `h`, `hasAlpha`, and `url`, a small picture
 */
export async function addImages(files, { count, onStep, runJobs }) {
  const { usable, problems } = checkFiles(files, count)
  const added = new Array(usable.length)
  let done = 0
  if (usable.length) {
    await runJobs("read", usable, {
      jobOf: (file) => ({ file }),
      onDone: ({ result, error }, i) => {
        const file = usable[i]
        const kind = kindOf(file)
        onStep(`Opening image ${++done} of ${usable.length}`)
        if (error) {
          problems.push(`“${file.name}” ${kind === "heic" ? "is a HEIC photo, which this browser cannot open. Save it as JPG first." : "could not be read. It may be damaged."}`)
          return
        }
        const { thumb, ...size } = result
        added[i] = { id: crypto.randomUUID(), file, name: file.name, kind, ...size, url: URL.createObjectURL(thumb) }
      },
    })
  }
  return { added: added.filter(Boolean), problems }
}
