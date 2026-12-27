/** Letters, accents and digits of every script, and the invisible joiners that some scripts need inside words. */
const UNSAFE = /(?<=[\p{L}\p{M}])([\u200c\u200d])(?=\p{L})|[^\p{L}\p{M}\p{N}\-_]/gu

/** Text with everything that is not safe in a filename replaced by "_". */
export const safeText = (text) => String(text).normalize("NFC").replace(UNSAFE, (_, joiner) => joiner ?? "_")

/**
 * A safe filename without its extension, from the chosen column of a CSV row, or from the
 * first column if none is given.
 */
export function rowFilename(row, index, header) {
  const value = header ? row[header] : Object.values(row)[0]
  const slug = [...safeText(value || "")].slice(0, 64).join("") // by character, because some take two units
  return slug || `record_${String(index + 1).padStart(3, "0")}`
}

/**
 * Add a number to a filename that is already taken: "Alice.pdf" → "Alice_2.pdf".
 * Ignores case, because "alice.pdf" and "Alice.pdf" are the same file on Windows and macOS.
 * @param {string} filename
 * @param {Set<string>} taken - Lowercased names used so far; the result is added to it.
 * @returns {string}
 */
export function uniqueFilename(filename, taken) {
  const dot = filename.lastIndexOf(".")
  let name = filename
  for (let n = 2; taken.has(name.toLowerCase()); n++) {
    name = `${filename.slice(0, dot)}_${n}${filename.slice(dot)}`
  }
  taken.add(name.toLowerCase())
  return name
}
