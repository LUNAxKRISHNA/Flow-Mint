import { PDFDocument, StandardFonts, degrees } from "@cantoo/pdf-lib"
import { describe, expect, it } from "vitest"
import { DEFAULT_MARKDOWN, toMarkdown } from "./markdown"
import { readText, WITH_FONT_NAMES } from "./readText"
import { openInNode, toFile } from "./testPdfs"

const WORDS = "the river rises in spring when snow melts on the hills and fills every stream along the way to the sea".split(" ")
/** Running text without capital letters, cut into lines of about `length` letters. */
function wrap(count, length, from = 0) {
  const lines = [""]
  for (let i = 0; i < count; i++) {
    const word = WORDS[(from + i) % WORDS.length]
    if (lines.at(-1).length + word.length > length) lines.push("")
    lines[lines.length - 1] += (lines.at(-1) ? " " : "") + word
  }
  return lines
}
const joined = (...args) => wrap(...args).join(" ")

/**
 * Make a PDF and convert it. Every entry of a page is [text or lines, x, y from the top, options].
 * Size is 10, and lines are 13 pt apart.
 */
async function convert(pages, settings = {}, { rotation = 0, edit } = {}) {
  const pdf = await PDFDocument.create()
  const [plain, bold] = [await pdf.embedFont(StandardFonts.Helvetica), await pdf.embedFont(StandardFonts.HelveticaBold)]
  for (const entries of pages) {
    const page = pdf.addPage([500, 700])
    for (const [text, x, y, { size = 10, isBold = false, turn = 0 } = {}] of entries) {
      [text].flat().forEach((line, i) => page.drawText(line, { x, y: 700 - y - i * 13, size, font: isBold ? bold : plain, rotate: degrees(turn) }))
    }
  }
  await edit?.(pdf)
  const doc = await openInNode(toFile("x.pdf", await pdf.save()), WITH_FONT_NAMES)
  const texts = []
  for (let n = 1; n <= doc.numPages; n++) texts.push(await readText(await doc.getPage(n), rotation))
  await doc.loadingTask.destroy()
  return toMarkdown(texts, { ...DEFAULT_MARKDOWN, ...settings })
}
const text = async (...args) => (await convert(...args)).markdown.trim()

describe("toMarkdown", () => {
  it("joins lines into paragraphs, and finds headings by size and weight", async () => {
    expect(await text([[
      ["Water report", 50, 100, { size: 20 }],
      [wrap(40, 80), 50, 130],
      [wrap(30, 80, 5), 50, 230],
      ["Results", 50, 300, { isBold: true }],
      [wrap(30, 80, 3), 50, 313],
    ]])).toBe(["# Water report", joined(40, 80), joined(30, 80, 5), "## Results", joined(30, 80, 3)].join("\n\n"))
  })

  it("starts a paragraph after a line that ends early", async () => {
    const full = wrap(30, 80).slice(0, 1)
    expect(await text([[[[...full, "Short end.", ...wrap(30, 80, 4)], 50, 100]]])).toBe(`${full} Short end.\n\n${joined(30, 80, 4)}`)
    expect(await text([[[["Mira Example", "Mill Road 5", "Minttown"], 50, 100]]])).toBe("Mira Example\n\nMill Road 5\n\nMinttown")
  })

  it("joins words that were split at the end of a line", async () => {
    const [first, ...others] = wrap(30, 70)
    expect(await text([[[[`${first} exam-`, `ple ${others[0]}`, ...others.slice(1)], 50, 100]]])).toContain(`${first} example ${others[0]}`)
  })

  it("reads columns one after the other", async () => {
    const [left, right] = [[...wrap(60, 38).slice(0, -1), "End."], wrap(60, 38, 7)]
    const title = ["A title over both columns that is quite long", 50, 80, { size: 18 }]
    const expected = `# ${title[0]}\n\n${left.join(" ")}\n\n${right.join(" ")}`
    expect(await text([[title, [left, 50, 120], [right, 270, 120]]])).toBe(expected)
    // Also when their lines are not at the same height
    expect(await text([[title, [left, 50, 120], [right, 270, 126]]])).toBe(expected)
  })

  it("writes lists, also inside each other", async () => {
    expect(await text([[
      ["•", 50, 100], [wrap(25, 70), 65, 100],
      ["•", 50, 130], ["Second", 65, 130],
      ["o", 70, 143], ["Inside", 85, 143],
      ["1. One", 50, 200], ["2. Two", 50, 213], ["b) Letters stay", 50, 226],
    ]])).toBe(`- ${joined(25, 70)}\n- Second\n  - Inside\n1. One\n2. Two\n- b) Letters stay`)
  })

  it("writes tables, also with cells of several lines and empty cells", async () => {
    const row = (y, ...cells) => cells.flatMap((cell, i) => (cell ? [[cell, 50 + i * 120, y]] : []))
    expect(await text([[
      ...row(100, "Station", "Notes", "Flow"),
      ...row(125, "North", ["Repaired", "in March"], "120"),
      ...row(165, "South", "", "8|5"),
      [wrap(30, 80), 50, 230],
    ]])).toBe(`| Station | Notes | Flow |\n| --- | --- | --- |\n| North | Repaired in March | 120 |\n| South |  | 8\\|5 |\n\n${joined(30, 80)}`)
  })

  it("keeps the lines of a cell together when rows are further apart", async () => {
    const row = (y, ...cells) => cells.map((cell, i) => [cell, 50 + i * 140, y])
    expect(await text([[
      ...row(100, "Work", "Finding", "Open"),
      ...row(120, ["Someone and", "others (2020)"], ["Works on small", "devices."], ["No study over", "many days."]),
      ...row(153, ["A review (2024–", "2025) [6]"], ["Splits matter", "a lot."], "Less."),
      ...row(186, "Short", "One line.", ["Two lines", "here."]),
    ]])).toBe([
      "| Work | Finding | Open |", "| --- | --- | --- |",
      "| Someone and others (2020) | Works on small devices. | No study over many days. |",
      "| A review (2024–2025) [6] | Splits matter a lot. | Less. |",
      "| Short | One line. | Two lines here. |",
    ].join("\n"))
  })

  it("writes sources as a list, but not a line that starts with one by chance", async () => {
    const [first, second] = wrap(26, 80)
    expect(await text([[
      [[first, `[5] ${second}`], 50, 100],
      ["[1]", 50, 200], [[first, "a second line, 2020."], 72, 200],
      ["[2] B. Author, another title, 2021.", 50, 230],
    ]])).toBe(`${first} [5] ${second}\n\n- [1] ${first} a second line, 2020.\n- [2] B. Author, another title, 2021.`)
  })

  it("does not make a list from numbers inside a sentence", async () => {
    const [first] = wrap(13, 78)
    expect(await text([[[[`(1) ${first}`, "then it goes on here; (2) and there is a second one."], 50, 100]]]))
      .toBe(`(1) ${first} then it goes on here; (2) and there is a second one.`)
  })

  it("keeps the hyphens of words that have one elsewhere", async () => {
    const [first] = wrap(12, 70)
    expect(await text([[
      ["This is peer-reviewed work.", 50, 60],
      [[`${first} peer-`, `reviewed and Real-`, "World"], 50, 100],
    ]])).toContain("peer-reviewed and")
  })

  it("closes spaced-out capitals, and keeps a small line under very large letters apart", async () => {
    expect(await text([[
      ["O C E A N I C", 50, 60, { size: 14 }], ["A I", 160, 60, { size: 14 }],
      ["Expedition", 50, 200, { size: 57 }], ["Mira Example", 100, 226, { size: 20 }],
      [wrap(40, 80), 50, 300],
    ]])).toMatch(/OCEANIC AI\n\n# Expedition\n\n## Mira Example\n/)
  })

  it("leaves out page numbers, and names repeated headers once", async () => {
    const page = (n) => [["Yearly report", 50, 30], [`Page ${n} of 3`, 230, 680], [`Text ${n} here.`, 50, 300]]
    expect(await text([page(1), page(2), page(3)])).toBe("<!-- On many pages: Yearly report -->\n\nText 1 here.\n\nText 2 here.\n\nText 3 here.")
    expect(await text([page(1), page(2)], { leaveOutRepeats: false })).toMatch(/Yearly report[^]*Page 1 of 3[^]*Yearly report[^]*Page 2 of 3/)
  })

  it("keeps numbers that differ, such as totals, and finds page numbers inside a title", async () => {
    const page = (total, n) => [[`Report 2026, page ${n}`, 50, 30], ["Hello", 50, 300], [`Total: ${total}`, 50, 670]]
    expect(await text([page(120, 7), page(85, 8), page(99, 9)]))
      .toBe("<!-- On many pages: Report 2026, page # -->\n\nHello\n\nTotal: 120\n\nHello\n\nTotal: 85\n\nHello\n\nTotal: 99")
  })

  it("joins a sentence over two pages, and marks pages if asked", async () => {
    const pages = [[[wrap(40, 80), 50, 100]], [[wrap(40, 80, 40), 50, 100]]]
    expect(await text(pages)).toBe(joined(80, 80))
    expect(await text(pages, { markPages: true })).toMatch(/^<!-- Page 1 -->\n\nthe river[^]*\n\n<!-- Page 2 -->\n\n/)
  })

  it("names pages without text", async () => {
    const { markdown, emptyPages } = await convert([[["Hello", 50, 100]], []])
    expect(emptyPages).toEqual([2])
    expect(markdown).toBe("Hello\n\n<!-- Page 2 has no text. It may be a scan or a picture. -->\n")
  })

  it("keeps characters from becoming Markdown", async () => {
    expect(await text([[["5 * 3 `a` <b> snake_case _x_", 50, 100], ["# no heading", 50, 200], ["-----", 50, 300]]]))
      .toBe("5 \\* 3 \\`a\\` \\<b> snake_case \\_x\\_\n\n\\# no heading\n\n\\-----")
  })

  it("reads turned pages, and puts text along the edge last", async () => {
    const sideways = [[["Along the edge", 480, 400, { turn: 90 }], ["First line of the page", 50, 100], ["Second line, further down", 50, 200]]]
    expect(await text(sideways)).toBe("First line of the page\n\nSecond line, further down\n\nAlong the edge")
    expect(await text([[["Upright once turned", 200, 300, { turn: 90 }]]], {}, { rotation: 90 })).toBe("Upright once turned")
  })

  it("includes what was filled in to a form", async () => {
    const edit = (pdf) => {
      const field = pdf.getForm().createTextField("name")
      field.setText("Mira Example")
      field.addToPage(pdf.getPage(0), { x: 90, y: 595, width: 200, height: 18 })
      const box = pdf.getForm().createCheckBox("agree")
      box.addToPage(pdf.getPage(0), { x: 90, y: 495, width: 12, height: 12 })
      box.check()
    }
    expect(await text([[["Name:", 50, 100], ["I agree", 110, 203]]], {}, { edit })).toBe("Name: Mira Example\n\n[x] I agree")
  })
})
