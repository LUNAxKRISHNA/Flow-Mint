import { uniqueFilename } from "@/shared/files/filenames"

const MOST_CHARACTERS = 120
const RESERVED = /^(con|prn|aux|nul|com\d|lpt\d)$/i // names that Windows does not allow
// eslint-disable-next-line no-control-regex
const UNSAFE = /[<>:"/\\|?*\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g

/** The parts of a pattern that change for every image. */
export const TOKENS = { "{name}": "Original name", "{number}": "Number", "{date}": "Today's date" }

const twoDigits = (value) => String(value).padStart(2, "0")
const isoDate = (date) => `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`

function clean(name) {
  const safe = [...name.normalize("NFC").replace(UNSAFE, "_")].slice(0, MOST_CHARACTERS).join("").trim().replace(/^\.+|[. ]+$/g, "")
  if (!safe) return "image"
  return RESERVED.test(safe) ? `${safe}_` : safe
}

/**
 * Filenames for all images, in order. Names that would repeat get a number.
 * @param {{ name: string, extension: string }[]} images - `name` is the original filename
 * @param {{ pattern: string, numberStart: number }} settings
 * @param {Date} [today]
 */
export function nameImages(images, { pattern, numberStart }, today = new Date()) {
  const taken = new Set()
  const digits = Math.max(3, String(numberStart + images.length - 1).length)
  return images.map(({ name, extension }, i) => {
    const values = {
      "{name}": name.replace(/\.[^.]{1,5}$/, ""),
      "{number}": String(numberStart + i).padStart(digits, "0"),
      "{date}": isoDate(today),
    }
    const filled = (pattern.trim() || "{name}").replace(/\{(name|number|date)\}/gi, (token) => values[token.toLowerCase()])
    return uniqueFilename(`${clean(filled)}.${extension}`, taken)
  })
}
