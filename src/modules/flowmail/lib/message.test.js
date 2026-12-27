import { describe, expect, it } from "vitest"
import { buildMessage, fillFields, isAddress, readFields, subjectFor } from "./message"

const row = { Name: "Zoë", Course: "Web Design", Note: "" }
const fromBase64 = (text) => new TextDecoder().decode(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)))
const decodeRaw = (raw) => atob(raw.replaceAll("-", "+").replaceAll("_", "/"))
const build = (changes) =>
  buildMessage({ to: "zoe@example.com", subject: "Hi", text: "Hello", html: "<p>Hello</p>", files: [{ name: "Zoë.pdf", blob: new Blob(["file"], { type: "application/pdf" }) }], ...changes })

describe("isAddress", () => {
  it.each(["a@b.co", "first.last+tag@mail.example.org", "o'neil@example.ac.in"])("accepts %s", (text) => {
    expect(isAddress(text)).toBe(true)
  })
  it.each(["", "a@b", "a b@c.com", "a@b.com, c@d.com", "A <a@b.com>", "a@b.com\r\nBcc: c@d.com", "a@b..com", "@b.com", `${"a".repeat(250)}@b.com`])("refuses %j", (text) => {
    expect(isAddress(text)).toBe(false)
  })
})

describe("fields", () => {
  it("fills columns in any case, and keeps unknown names", () => {
    expect(fillFields("Hi {{ name }}, {{Course}}{{Note}} {{Date}}", row)).toBe("Hi Zoë, Web Design {{Date}}")
  })
  it("does not fill a value that looks like a field", () => {
    expect(fillFields("{{Name}}", { Name: "{{Course}}", Course: "x" })).toBe("{{Course}}")
  })
  it("lists columns and unknown names once", () => {
    expect(readFields("{{Name}} {{name}} {{Date}} {{Date}}", Object.keys(row))).toEqual({ columns: ["Name"], unknown: ["Date"] })
  })
  it("keeps the subject on one line", () => {
    expect(subjectFor("For {{Name}}", { Name: "A\r\nBcc: x@y.com" })).toBe("For A Bcc: x@y.com")
  })
})

describe("buildMessage", () => {
  it("writes the address, text, and file", async () => {
    const message = decodeRaw(await build({ text: "Hello Zoë\nBye", html: "<p><b>Zoë</b></p>" }))
    const boundary = message.match(/boundary="(.+)"/)[1]
    const [head, body, file, end] = message.split(new RegExp(`--${boundary}(?!_)`))
    const [, text, html] = body.split(`--${boundary}_text`)
    expect(head).toContain("To: zoe@example.com\r\n")
    expect(fromBase64(text.split("\r\n\r\n")[1].trim())).toBe("Hello Zoë\r\nBye")
    expect(html).toContain("Content-Type: text/html; charset=UTF-8\r\n")
    expect(fromBase64(html.split("\r\n\r\n")[1].trim())).toBe("<p><b>Zoë</b></p>")
    expect(file).toContain("Content-Type: application/pdf\r\n")
    expect(file).toContain(`filename="document.pdf"; filename*=UTF-8''Zo%C3%AB.pdf`)
    expect(fromBase64(file.split("\r\n\r\n")[1].trim())).toBe("file")
    expect(end).toBe("--\r\n")
  })
  it("splits a long subject without breaking a character", async () => {
    const subject = "🎓 शुभकामनाएँ ".repeat(12)
    const head = decodeRaw(await build({ subject })).split("MIME-Version")[0]
    const words = [...head.matchAll(/=\?UTF-8\?B\?(.+?)\?=/g)]
    expect(words.length).toBeGreaterThan(1)
    words.forEach(([word]) => expect(word.length).toBeLessThanOrEqual(75))
    expect(words.map(([, text]) => fromBase64(text)).join("")).toBe(subject)
  })
  it("keeps every byte of a large file, in short lines", async () => {
    const bytes = Uint8Array.from({ length: 200_000 }, (_, i) => (i * 7) % 256)
    const message = decodeRaw(await build({ files: [{ name: "a.png", blob: new Blob([bytes], { type: "image/png" }) }] }))
    const lines = message.split("filename*=UTF-8''a.png\r\n\r\n")[1].split("\r\n--")[0].split("\r\n")
    expect(Math.max(...lines.map((line) => line.length))).toBe(76)
    expect(Uint8Array.from(atob(lines.join("")), (c) => c.charCodeAt(0))).toEqual(bytes)
  })
  it("sends several files, or none", async () => {
    const file = (name) => ({ name, blob: new Blob(["x"], { type: "text/plain\r\nBcc: c@d.com" }) })
    const two = decodeRaw(await build({ files: [file("a.txt"), file("b's.txt")] }))
    expect(two.match(/Content-Disposition/g)).toHaveLength(2)
    expect(two).toContain("filename*=UTF-8''b%27s.txt")
    expect(two).not.toContain("Bcc")
    const none = decodeRaw(await build({ files: [] }))
    expect(none).not.toContain("Content-Disposition")
    expect(none.trimEnd()).toMatch(/--$/)
  })
  it("refuses an address with a second header", async () => {
    await expect(build({ to: "a@b.com\r\nBcc: c@d.com" })).rejects.toThrow()
  })
})
