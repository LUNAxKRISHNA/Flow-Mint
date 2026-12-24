import { PDFName, PDFString, StandardFonts } from "@cantoo/pdf-lib"
import { describe, expect, it, vi } from "vitest"
import { readFiles } from "./files"
import { DEFAULT_SETTINGS, planSheets } from "./sheet"
import { makePdf, openInNode, readTexts, toFile } from "./testPdfs"
import { writeSheets } from "./writeSheets"

/** The whole way from files to sheets. `turn` is what the user adds. */
async function makeSheets(sources, settings, turn = 0) {
  const { added, problems } = await readFiles(sources, { files: 0, pages: 0, bytes: 0 }, undefined, { open: openInNode })
  expect(problems).toEqual([])
  const pages = added.flatMap((file, i) => file.pages.map(({ box, rotate }, index) => ({ file: i, index, box, rotation: (rotate + turn) % 360 })))
  const plan = planSheets(pages, { ...DEFAULT_SETTINGS, ...settings })
  const files = added.map(({ name, blob, pages: { length } }) => ({ name, blob, pageCount: length }))
  const bytes = await writeSheets(plan, pages, files)
  return { plan, bytes, sheets: await readTexts(toFile("sheets.pdf", bytes)) }
}

const names = (sheets) => sheets.map((sheet) => sheet.texts.map(({ str }) => str))

describe("writeSheets", () => {
  it("keeps every page and its text, in order, over several files", async () => {
    const { sheets, plan } = await makeSheets([toFile("a.pdf", await makePdf("A", 3)), toFile("b.pdf", await makePdf("B", 2))])
    expect(names(sheets)).toEqual([["A-1", "A-2", "A-3", "B-1"], ["B-2"]])
    expect(sheets[0].w).toBeCloseTo(plan.w)
    expect(sheets[0].h).toBeCloseTo(plan.h)
  })

  // pdfjs says where the text is on the original as people see it. On the sheet it has to be at the
  // same place within the page, however the page is turned or cropped. 0.5 mm is 1.42 pt.
  const crop = [50, 150, 200, 300]
  it.each([0, 90, 180, 270].flatMap((turn) => [[turn, 0, undefined], [turn, 0, crop], [0, turn, crop], [turn, 90, undefined]]))(
    "puts a page turned %i° in the file and %i° by the user in the right place (crop: %s)",
    async (fileTurn, userTurn, cropBox) => {
      const original = await makePdf("T", 2, { turn: fileTurn, crop: cropBox })
      const { sheets, plan } = await makeSheets([toFile("t.pdf", original)], { perSheet: 2 }, userTurn)
      const [seen] = await readTexts(toFile("t.pdf", await makePdf("T", 1, { turn: (fileTurn + userTurn) % 360, crop: cropBox })))
      plan.sheets[0].forEach((place, i) => {
        const scale = place.w / seen.w
        expect(Math.abs(sheets[0].texts[i].x - (place.x + seen.texts[0].x * scale))).toBeLessThan(0.1)
        expect(Math.abs(sheets[0].texts[i].y - (place.y + seen.texts[0].y * scale))).toBeLessThan(0.1)
      })
    }
  )

  it("leaves a space for a blank page", async () => {
    const source = await makePdf("A", 1, { edit: (doc) => { doc.addPage(); doc.addPage().drawText("last") } })
    const { sheets, plan } = await makeSheets([toFile("a.pdf", source)])
    expect(names(sheets)).toEqual([["A-1", "last"]])
    expect(sheets[0].texts[1].y).toBeGreaterThan(plan.sheets[0][2].y)
  })

  it("keeps filled-in fields, but not hidden ones", async () => {
    const source = await makePdf("Form", 1, {
      edit: (doc) => {
        const add = (key, text, y) => {
          const field = doc.getForm().createTextField(key)
          field.setText(text)
          field.addToPage(doc.getPage(0), { x: 40, y, width: 200, height: 24 })
          return field
        }
        add("name", "Filled in", 400)
        add("secret", "Hidden", 300).acroField.getWidgets()[0].setFlagTo(2, true)
        // Some programs save the value, but not how it looks
        const bare = add("bare", "No drawing", 100)
        doc.getForm().updateFieldAppearances(doc.fonts?.[0])
        bare.acroField.getWidgets()[0].dict.delete(PDFName.of("AP"))
      },
    })
    const { sheets, plan } = await makeSheets([toFile("form.pdf", source)])
    const texts = names(sheets)[0]
    expect(texts).toContain("Filled in")
    expect(texts).toContain("No drawing")
    expect(texts).not.toContain("Hidden")
    const place = plan.sheets[0][0]
    const field = sheets[0].texts.find(({ str }) => str === "Filled in")
    const seenY = (field.y - place.y) / (place.h / 500)
    expect(seenY).toBeGreaterThan(500 - 424)
    expect(seenY).toBeLessThan(500 - 400)
  })

  it("stores what pages share only once", async () => {
    const source = await makePdf("S", 40, { edit: async (doc) => { await doc.embedFont(StandardFonts.Courier); doc.catalog.set(PDFName.of("Note"), PDFString.of("x".repeat(9000))) } })
    const { bytes } = await makeSheets([toFile("s.pdf", source)])
    expect(bytes.length).toBeLessThan(source.length * 1.1)
  })

  it("names the file when a page cannot be copied", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    const source = await makePdf("A", 1)
    const page = { file: 0, index: 0, box: [0, 0, 300, 500], rotation: 0 }
    const plan = planSheets([page], DEFAULT_SETTINGS)
    const write = (file) => writeSheets(plan, [page], [{ name: "odd.pdf", pageCount: 1, ...file }])
    await expect(write({ blob: new Blob([source]), pageCount: 7 })).rejects.toThrow(/“odd.pdf”/)
    await expect(write({ blob: new Blob(["nothing"]) })).rejects.toThrow(/“odd.pdf”/)
  })
})
