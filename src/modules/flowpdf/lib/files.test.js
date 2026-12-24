import { PDFDocument } from "@cantoo/pdf-lib"
import { describe, expect, it, vi } from "vitest"
import { MAX_BYTES, MAX_FILES, MAX_PAGES, readFiles, usage } from "./files"
import { pagesOf } from "./pages"
import { makePdf, openInNode, toFile } from "./testPdfs"

const NONE = { files: 0, pages: 0, bytes: 0 }
const TOOLS = { open: openInNode }
const read = (files, used = NONE, tools = {}) => readFiles(files, used, undefined, { ...TOOLS, ...tools })

const lock = async (userPassword) => {
  const doc = await PDFDocument.load(await makePdf("L", 1))
  doc.encrypt({ userPassword, ownerPassword: "owner" })
  return doc.save()
}

describe("readFiles", () => {
  it("reads the visible area and direction of every page", async () => {
    const { added, problems } = await read([toFile("a.pdf", await makePdf("A", 2, { turn: 90, crop: [50, 100, 200, 300] }))])
    expect(problems).toEqual([])
    expect(added[0]).toMatchObject({ name: "a.pdf", pages: [{ box: [50, 100, 250, 400], rotate: 90 }, { rotate: 90 }] })
  })

  it("sorts out locked and damaged files, and keeps the others", async () => {
    const { added, problems, locked } = await read([
      toFile("locked.pdf", await lock("secret")),
      toFile("fake.pdf", new TextEncoder().encode("not a PDF")),
      toFile("empty.pdf", new Uint8Array()),
      toFile("good.pdf", await makePdf("G", 1)),
      toFile("no-editing.pdf", await lock("")),
    ])
    expect(added.map((file) => file.name)).toEqual(["good.pdf", "no-editing.pdf"])
    expect(problems).toHaveLength(3)
    expect(locked.map((file) => file.name)).toEqual(["locked.pdf"])
    expect(problems[0]).toMatch(/“fake.pdf” is damaged/)
    expect(problems[1]).toMatch(/“empty.pdf” is damaged/)
    expect(problems[2]).toMatch(/“no-editing.pdf” limits printing/)
  })

  it("accepts files up to each limit, and names what is over it", async () => {
    const two = toFile("two.pdf", await makePdf("T", 2))
    expect((await read([two], { ...NONE, files: MAX_FILES - 1 })).added).toHaveLength(1)
    expect((await read([two], { ...NONE, pages: MAX_PAGES - 2 })).added).toHaveLength(1)
    expect((await read([two], { ...NONE, bytes: MAX_BYTES - two.size })).added).toHaveLength(1)

    expect((await read([two], { ...NONE, files: MAX_FILES })).problems[0]).toMatch(/50 files/)
    expect((await read([two], { ...NONE, pages: MAX_PAGES - 1 })).problems[0]).toMatch(/has 2 pages.*500/)
    expect((await read([two], { ...NONE, bytes: MAX_BYTES - two.size + 1 })).problems[0]).toMatch(/200 MB/)
  })

  it("gives another reason when pdfjs itself fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    const { problems } = await readFiles([toFile("a.pdf", new Uint8Array(1))], NONE, undefined, { open: async () => { throw Object.assign(new Error(), { reason: "other" }) } })
    expect(problems[0]).toMatch(/could not be opened/)
  })

  it("adds a photo as one page, and names photos that cannot be read", async () => {
    const photo = (name) => new File(["x"], name, { type: "image/jpeg" })
    const tools = {
      readPhoto: async ({ name }) => { if (name !== "good.jpg") throw new Error("unreadable") },
      writePhoto: async () => new Blob([await makePdf("P", 2)]),
    }
    const { added, problems } = await read([photo("good.jpg"), photo("bad.jpg"), new File(["x"], "new.HEIC")], { ...NONE, pages: MAX_PAGES - 1 }, tools)
    expect(added).toHaveLength(1)
    expect(added[0]).toMatchObject({ name: "good.jpg", isPhoto: true })
    expect(pagesOf(added[0])).toHaveLength(1)
    expect(problems).toEqual([expect.stringMatching(/bad.jpg” could not be read/), expect.stringMatching(/new.HEIC” is a HEIC photo/)])
  })
})

it("counts only files that still have pages", async () => {
  const { added } = await read([toFile("a.pdf", await makePdf("A", 2)), toFile("b.pdf", await makePdf("B", 1))])
  expect(usage(added, pagesOf(added[0]).slice(1))).toEqual({ files: 1, pages: 1, bytes: added[0].blob.size })
})
