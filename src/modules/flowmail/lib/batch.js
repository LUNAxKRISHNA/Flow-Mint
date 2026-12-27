import { GmailError } from "./gmail"
import { isAddress } from "./message"

/** Most emails in one go. Gmail allows about 500 a day, and people need some for themselves. */
export const MAX_EMAILS = 400

const GAP = 1500 // ms between emails, well inside what Gmail accepts
const RETRY_AFTER = [5_000, 15_000, 45_000] // ms, while Gmail is busy
const MAX_PROBLEMS = 3 // in a row, before it stops

/**
 * A short code for an address, so that a project remembers who got an email without storing addresses.
 * It is not secret: whoever has an address can check it. (cyrb53, 53 bits)
 */
function codeOf(text) {
  let a = 0xdeadbeef
  let b = 0x41c6ce57
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 2654435761)
    b = Math.imul(b ^ text.charCodeAt(i), 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36)
}

/**
 * What happens with each row.
 * An address that is there twice gets two emails, so the second one has a key of its own.
 *
 * @param {Object[]} rows
 * @param {string} header - Column with the addresses.
 * @param {Object} emailed - { key: "sent" | "unsure" } from earlier.
 * @param {(index: number) => boolean} [hasFiles] - False when the file of a row is missing.
 * @returns {{ index: number, address: string, key: string | null, status: "ready" | "sent" | "unsure" | "invalid" | "noFile", isRepeat: boolean }[]}
 */
export function planEmails(rows, header, emailed, hasFiles = () => true) {
  const counts = new Map()
  return rows.map((row, index) => {
    const address = String(row[header] ?? "").trim()
    if (!isAddress(address)) return { index, address, key: null, status: "invalid", isRepeat: false }
    const person = address.toLowerCase()
    const count = (counts.get(person) ?? 0) + 1
    counts.set(person, count)
    const key = `${codeOf(person)}-${count}`
    return { index, address, key, status: emailed[key] ?? (hasFiles(index) ? "ready" : "noFile"), isRepeat: count > 1 }
  })
}

const wait = (ms, signal) =>
  new Promise((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason)
    const onAbort = () => { clearTimeout(timer); reject(signal.reason) }
    const timer = setTimeout(() => { signal.removeEventListener("abort", onAbort); resolve() }, ms)
    signal.addEventListener("abort", onAbort, { once: true })
  })

async function sendPatiently(send, signal) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await send()
    } catch (err) {
      if (err.kind !== "busy" || attempt >= RETRY_AFTER.length) throw err
      await wait(RETRY_AFTER[attempt], signal)
    }
  }
}

/**
 * Send emails one after the other. An email is recorded as unsure before it is sent, so that
 * closing the page at any moment can never lead to sending it twice.
 *
 * @param {Object} options
 * @param {{ index: number, key: string }[]} options.emails
 * @param {(email: Object) => Promise<string>} options.prepare - Makes the message. A `rejected` error skips the row.
 * @param {(raw: string) => Promise<void>} options.send
 * @param {(key: string, state: "sent" | "unsure" | null) => Promise<void>} options.record - Null forgets it.
 * @param {(email: Object, message: string) => void} options.onProblem - An email that was not sent, or may not be.
 * @param {AbortSignal} options.signal - Stops after the email that is on its way.
 * @throws {GmailError | Error} when the rest cannot be sent now, or an AbortError when stopped
 */
export async function sendEmails({ emails, prepare, send, record, onProblem, signal }) {
  let problems = 0
  for (const [i, email] of emails.entries()) {
    signal.throwIfAborted()
    if (i > 0) await wait(GAP, signal)
    try {
      const raw = await prepare(email)
      signal.throwIfAborted()
      await record(email.key, "unsure")
      try {
        await sendPatiently(() => send(raw), signal)
      } catch (err) {
        if (err.kind !== "unsure") await record(email.key, null)
        throw err
      }
      await record(email.key, "sent")
      problems = 0
    } catch (err) {
      if (!["rejected", "unsure"].includes(err.kind)) throw err
      onProblem(email, err.message)
      if (++problems === MAX_PROBLEMS && i < emails.length - 1) {
        throw new GmailError("stopped", `Sending stopped after ${MAX_PROBLEMS} problems in a row. The last one was: ${err.message}`, { cause: err })
      }
    }
  }
}
