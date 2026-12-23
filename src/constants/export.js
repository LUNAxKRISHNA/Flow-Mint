/** Most CSV rows in one export. */
export const MAX_ROWS = 500

export const EXPORT_FORMATS = {
  pdf: { short: "PDF", label: "PDF files", detail: "One per row, in a ZIP", type: "image/jpeg" },
  png: { short: "PNG", label: "PNG images", detail: "One per row, in a ZIP", type: "image/png" },
  "combined-pdf": { short: "1 PDF", label: "Single PDF", detail: "One page per row, to print", type: "image/jpeg" },
}
