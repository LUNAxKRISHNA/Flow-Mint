import { describe, expect, it, vi } from "vitest"
import { createZip } from "@/shared/export/zip"
import { rowFilename, uniqueFilename } from "@/shared/files/filenames"
import { addFiles, matchFiles } from "./files"

const file = (name) => ({ name, blob: new Blob([name]) })
const names = (rows, files) => matchFiles(rows.map((Name) => ({ Name })), "Name", files.map(file)).matches.map((match) => match?.name ?? null)

describe("matchFiles", () => {
  it("finds the files that FlowGen makes, whatever is in the names", () => {
    const people = ["Zoë Ana", "O'Neil, Jr.", "नमस्ते दुनिया", "Bob", "bob", "x".repeat(80), "Bob"]
    const taken = new Set()
    const files = people.map((Name, i) => uniqueFilename(`${rowFilename({ Name }, i, "Name")}.pdf`, taken))
    expect(names(people, [...files].reverse())).toEqual(files)
    expect(matchFiles(people.map((Name) => ({ Name })), "Name", files.map(file)).numbered).toBe(2)
  })
  it("finds a full filename, also for several rows", () => {
    expect(names(["Team A.pdf", "team a.PDF", "Team B"], ["Team A.pdf", "Team B.png"])).toEqual(["Team A.pdf", "Team A.pdf", "Team B.png"])
  })
  it("never guesses", () => {
    expect(names(["Bob", "Bob", "Ann", ""], ["Bob.pdf", "Anna.pdf"])).toEqual(["Bob.pdf", null, null, null])
    expect(names(["Ann"], ["Ann.pdf", "Ann.png"])).toEqual([null])
  })
})

describe("addFiles", () => {
  it("opens a ZIP, and replaces files with the same name", async () => {
    const zip = await createZip([file("one.pdf"), file("folder/two.png"), file("__MACOSX/one.pdf"), file(".DS_Store")])
    const { files, error } = await addFiles([file("ONE.pdf"), file("three.txt")], [new File([zip], "all.zip")])
    expect(error).toBeNull()
    expect(files.map(({ name }) => name)).toEqual(["one.pdf", "three.txt", "two.png"])
    expect(await files[0].blob.text()).toBe("one.pdf")
    expect(files[0].blob.type).toBe("application/pdf")
  })
  it("keeps the others when a ZIP is damaged", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    const { files, error } = await addFiles([], [new File(["no"], "bad.zip"), new File(["a"], "a.pdf")])
    expect(error).toContain("bad.zip")
    expect(files.map(({ name }) => name)).toEqual(["a.pdf"])
  })
})
