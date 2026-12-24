import { matchHeader } from "@/shared/csv/csv"
import { fitsInCode } from "@/shared/qr/code"

/**
 * Sort the rows of a CSV by whether they can become a code.
 * @returns {{ ready: number[], empty: number[], tooLong: number[] }} indexes of rows
 */
export function checkRows(rows, column, level) {
  const result = { ready: [], empty: [], tooLong: [] }
  rows.forEach((row, i) => {
    const text = row[column] ?? ""
    const list = !text ? "empty" : fitsInCode(text, level) ? "ready" : "tooLong"
    result[list].push(i)
  })
  return result
}

/** "Row 4", "Rows 4 and 9", or "Rows 4, 9, 12, and 20 more", counted from 1. */
export function nameRows(indexes) {
  const shown = indexes.slice(0, 3).map((i) => i + 1)
  const more = indexes.length - shown.length
  if (indexes.length === 1) return `Row ${shown[0]}`
  if (more > 0) return `Rows ${shown.join(", ")}, and ${more} more`
  return `Rows ${shown.slice(0, -1).join(", ")} and ${shown.at(-1)}`
}

/** Keep the chosen columns that this file has, and find one for the content. */
export function chooseColumns(columns, headers) {
  const keep = (column) => (headers.includes(column) ? column : null)
  const likely = ["link", "url", "website", "content", "qr"].map((word) => matchHeader(word, headers)).find(Boolean)
  return {
    content: keep(columns.content) ?? likely ?? headers[0],
    filename: keep(columns.filename),
    caption: keep(columns.caption),
  }
}
