import { fillFields } from "./message"

/**
 * The message is kept as the HTML that the text editor writes: paragraphs, lists, links, and styles only.
 * Email apps ignore style sheets, so every style has to be on the element itself.
 */

/** Fonts that computers and phones already have. Email apps do not load web fonts. */
export const FONTS = {
  Arial: "Arial, Helvetica, sans-serif",
  Verdana: "Verdana, Geneva, sans-serif",
  Tahoma: "Tahoma, Geneva, sans-serif",
  "Trebuchet MS": "'Trebuchet MS', Helvetica, sans-serif",
  Georgia: "Georgia, serif",
  "Times New Roman": "'Times New Roman', Times, serif",
  "Courier New": "'Courier New', Courier, monospace",
}
export const SIZES = { Small: "12px", Normal: "15px", Large: "20px", Huge: "28px" }

/** How text looks until the user changes it, in the editor and in the email. */
export const BASE_STYLE = { fontFamily: FONTS.Arial, fontSize: SIZES.Normal, lineHeight: 1.5, color: "#1a1a1a" }

const TAG = "<[^>]*>"
/** A field in which part of the name can be formatted, such as `{{Na<strong>me</strong>}}`. Never across two lines. */
const FIELD = new RegExp(`\\{((?:${TAG})*)\\{((?:[^{}<]|${TAG})*)\\}((?:${TAG})*)\\}`, "g")
const BREAK = /<\/?(?:p|br|ul|ol|li)\b/

const escapeHtml = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const unescapeHtml = (html) =>
  html.replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&")

/**
 * Fill in the values of a row. They are always shown as plain text, whatever is in the CSV.
 * Formatting that starts or ends inside a field is kept after the value, so that every tag still has its partner.
 */
export function fillHtml(html, row) {
  return html.replace(FIELD, (token, before, inside, after) => {
    if (BREAK.test(token)) return token
    const plain = `{{${unescapeHtml(inside.replace(new RegExp(TAG, "g"), ""))}}}`
    const value = fillFields(plain, row)
    if (value === plain) return token
    const tags = (before + inside + after).match(new RegExp(TAG, "g")) ?? []
    return escapeHtml(value).replace(/\r?\n/g, "<br>") + tags.join("")
  })
}

const withoutProtocol = (address) => address.replace(/^(?:https?:\/\/|mailto:|tel:)/, "")

/** The message without formatting, for email apps that show only text, and for finding fields. */
export function toText(html) {
  const text = html
    .replace(/<li[^>]*>\s*(?:<p[^>]*>)?/g, "- ")
    .replace(/<\/p>\s*(?=<\/li>)/g, "")
    .replace(/<a [^>]*?href="([^"]*)"[^>]*>(.*?)<\/a>/g, (_, href, label) =>
      withoutProtocol(label.replace(new RegExp(TAG, "g"), "")) === withoutProtocol(href) ? label : `${label} (${href})`)
    .replace(/<br[^>]*>|<\/p>|<\/li>/g, "\n")
    .replace(new RegExp(TAG, "g"), "")
  return unescapeHtml(text).trim()
}

/** The body of the email. Paragraphs are lines without space between them, as in the editor. */
export function toEmailHtml(html) {
  const { fontFamily, fontSize, lineHeight, color } = BASE_STYLE
  const content = html
    .replace(/<p( [^>]*)?><\/p>/g, "<p$1><br></p>") // an empty line would have no height
    .replace(/<p style="/g, '<p style="margin:0;')
    .replace(/<p>/g, '<p style="margin:0">')
    .replace(/<(ul|ol)([^>]*)>/g, '<$1$2 style="margin:0;padding-left:24px">')
  return `<div style="font-family:${fontFamily};font-size:${fontSize};line-height:${lineHeight};color:${color};white-space:pre-wrap">${content}</div>`
}

/** A message from before there was formatting is plain text. */
export const upgradeBody = (body) =>
  !body || body.startsWith("<") ? body : body.split("\n").map((line) => `<p>${escapeHtml(line)}</p>`).join("")
