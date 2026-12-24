/** A problem with the file that the user can fix. The message is shown to them. */
export class CsvError extends Error {}

/** Excel does not always save CSV files as UTF-8, so fall back to its other encodings. */
function decode(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes)
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder("windows-1252").decode(bytes)
  }
}

/** Give blank columns a name and number repeated ones, so that every header is unique. */
function nameHeaders(cells, warnings) {
  const taken = new Set(cells.filter(Boolean))
  const used = new Set()

  return cells.map((cell, i) => {
    const base = cell || `Column ${i + 1}`
    let name = base
    for (let n = 2; used.has(name) || (name !== cell && taken.has(name)); n++) name = `${base} (${n})`
    used.add(name)

    if (!cell) warnings.push(`Column ${i + 1} has no name, so it is called "${name}".`)
    else if (name !== cell) warnings.push(`There is more than one "${cell}" column. One is now called "${name}".`)
    return name
  })
}

/**
 * Read a CSV file whose first row holds the column names.
 * @param {Blob} file
 * @returns {Promise<{ headers: string[], rows: Object[], warnings: string[] }>}
 * @throws {CsvError} when the file cannot be used
 */
export async function parseCsv(file) {
  const [{ default: Papa }, buffer] = await Promise.all([import("papaparse"), file.arrayBuffer()])

  const { data, errors } = Papa.parse(decode(new Uint8Array(buffer)), {
    skipEmptyLines: "greedy",
    delimitersToGuess: [",", ";", "\t"],
  })

  if (data.length === 0) throw new CsvError("This file is empty.")
  const quoteError = errors.find((error) => error.type === "Quotes")
  if (quoteError) {
    throw new CsvError(`The quotation marks around a value near row ${quoteError.row + 1} do not match. Fix them and upload the file again.`)
  }

  const cells = data.map((row) => row.map((cell) => cell.trim()))
  // Spreadsheets often export unused columns at the end
  const isUsed = (column) => cells.some((row) => row[column])
  let width = cells[0].length
  while (width > 0 && !isUsed(width - 1)) width--

  const warnings = []
  const headers = nameHeaders(cells[0].slice(0, width), warnings)
  const body = cells.slice(1)
  if (body.length === 0) throw new CsvError("This file has column names but no rows below them.")

  const tooLong = body.filter((row) => row.slice(width).some(Boolean)).length
  if (tooLong > 0) {
    warnings.push(
      `${tooLong} ${tooLong === 1 ? "row has" : "rows have"} more values than there are columns, and the extra values are ignored. If a value contains a comma, put quotation marks around it.`
    )
  }

  const rows = body.map((row) => Object.fromEntries(headers.map((header, i) => [header, row[i] ?? ""])))
  return { headers, rows, warnings }
}

/**
 * Read a file that the user chose, and explain what is wrong if it cannot be used.
 * @param {File} file
 * @returns {Promise<{ data?: { headers: string[], rows: Object[], warnings: string[], fileName: string }, error?: string }>}
 */
export async function openCsv(file) {
  if (!file.name.toLowerCase().endsWith(".csv")) {
    return { error: "This is not a CSV file. In Excel or Google Sheets, save or download it as CSV first." }
  }
  try {
    return { data: { ...(await parseCsv(file)), fileName: file.name } }
  } catch (err) {
    if (!(err instanceof CsvError)) console.error("Could not read CSV:", err)
    return { error: err instanceof CsvError ? err.message : "This file could not be read. Try again." }
  }
}

/** Why a file cannot be exported at once, or null. */
export const rowLimitError = (rows, most) =>
  rows.length > most ? `This file has ${rows.length} rows. The limit is ${most}, so split it into smaller files.` : null

const normalize = (text) => text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, "")

/**
 * Find the column that best fits a field name: the same name first, then a partial match.
 * Ignores case, spaces and punctuation.
 * @param {string} fieldName
 * @param {string[]} headers
 * @returns {string | undefined}
 */
export function matchHeader(fieldName, headers) {
  const field = normalize(fieldName)
  if (!field) return undefined

  return (
    headers.find((header) => normalize(header) === field) ??
    headers.find((header) => {
      const column = normalize(header)
      return column && (column.includes(field) || field.includes(column))
    })
  )
}
