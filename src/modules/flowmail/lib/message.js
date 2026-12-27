/** The most that is attached to one email. Gmail allows 25 MB for a whole email, and encoding a file adds a third. */
export const MAX_FILE_BYTES = 15e6

const FIELD = /\{\{\s*([^{}]+?)\s*\}\}/g

const safeType = (type) => (/^[\w.+-]+\/[\w.+-]+$/.test(type) ? type : "application/octet-stream")
const encodeName = (name) => encodeURIComponent(name).replace(/['()*!]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`)

/** One plain address. Anything else in the cell, such as a second address or a name, is refused. */
const ADDRESS = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.[a-z][a-z0-9-]*[a-z0-9]$/i

export const isAddress = (text) => text.length <= 254 && ADDRESS.test(text)

const findHeader = (name, headers) =>
  headers.find((header) => header === name) ?? headers.find((header) => header.toLowerCase() === name.toLowerCase())

/** Replace each `{{column}}` with the value of the row. Unknown names stay as they are. */
export function fillFields(text, row) {
  const headers = Object.keys(row)
  return text.replace(FIELD, (token, name) => {
    const header = findHeader(name, headers)
    return header === undefined ? token : String(row[header] ?? "").trim()
  })
}

/** The columns that a text uses, and the names in it that are not a column. */
export function readFields(text, headers) {
  const names = [...text.matchAll(FIELD)].map((match) => match[1])
  const used = names.map((name) => findHeader(name, headers))
  return {
    columns: [...new Set(used.filter((header) => header !== undefined))],
    unknown: [...new Set(names.filter((_, i) => used[i] === undefined))],
  }
}

/** The subject of one row, always on one line, so that a value cannot add a header to the email. */
export const subjectFor = (subject, row) => fillFields(subject, row).replace(/[\s\p{Cc}]+/gu, " ").trim()

function toBase64(bytes) {
  let binary = ""
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}

const encodeText = (text) => toBase64(new TextEncoder().encode(text))
const wrapLines = (base64) => base64.replace(/.{76}(?=.)/g, "$&\r\n")

/** A header value in any script. Each part is at most 75 characters, and never splits a character. */
function encodeHeader(text) {
  const parts = [""]
  for (const char of text) {
    const longer = parts.at(-1) + char
    if (new TextEncoder().encode(longer).length > 45) parts.push(char)
    else parts[parts.length - 1] = longer
  }
  return parts.map((part) => `=?UTF-8?B?${encodeText(part)}?=`).join("\r\n ")
}

/**
 * One email with its files, as formatted and as plain text, in the form that the Gmail API expects.
 * There is no sender, because Gmail adds the account that is signed in.
 *
 * @param {{ to: string, subject: string, text: string, html: string, files: { name: string, blob: Blob }[] }} email
 * @returns {Promise<string>} base64url
 */
export async function buildMessage({ to, subject, text, html, files }) {
  if (!isAddress(to)) throw new Error("Not an email address")
  const boundary = `flowmint_${Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("")}`
  const textPart = (type, content) => [`Content-Type: text/${type}; charset=UTF-8`, "Content-Transfer-Encoding: base64", "", wrapLines(encodeText(content))]
  const attachments = await Promise.all(files.map(async ({ name, blob }) => [
    `--${boundary}`,
    `Content-Type: ${safeType(blob.type)}`,
    "Content-Transfer-Encoding: base64",
    // The first name is for old mail apps that cannot read the second
    `Content-Disposition: attachment; filename="document${name.match(/\.[a-z0-9]{1,8}$/i)?.[0] ?? ""}"; filename*=UTF-8''${encodeName(name)}`,
    "",
    wrapLines(toBase64(new Uint8Array(await blob.arrayBuffer()))),
  ]))

  const message = [
    `To: ${to}`,
    `Subject: ${encodeHeader(subject)}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    `Content-Type: multipart/alternative; boundary="${boundary}_text"`,
    "",
    // Email apps show the last one that they understand
    `--${boundary}_text`,
    ...textPart("plain", text.replace(/\r?\n/g, "\r\n")),
    `--${boundary}_text`,
    ...textPart("html", html),
    `--${boundary}_text--`,
    ...attachments.flat(),
    `--${boundary}--`,
    "",
  ].join("\r\n")
  return btoa(message).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "")
}
