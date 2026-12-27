/** The Google project that asks for permission to send. It is public. Without one, nothing about email is shown. */
export const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
export const CAN_EMAIL = Boolean(CLIENT_ID)

let waiting = null

/**
 * Give finished files to FlowMail, then open `/flowmail/new`. They only stay in memory.
 *
 * @param {Object} work
 * @param {{ id: string, name: string, path: string }} work.source - The project they come from. It always opens the same mailing.
 * @param {{ headers: string[], rows: Object[], warnings: string[], fileName: string }} work.csv
 * @param {{ name: string, blob: Blob }[]} work.files - One for each row, in the same order.
 * @param {string} work.fileHeader - Column that the files are named after.
 */
export function handToMail(work) {
  waiting = work
}

/** What was handed over last, or null. It stays, so that the mailing can be left and opened again. */
export const getHandedWork = () => waiting
