import { PDFDocument } from "@cantoo/pdf-lib"
import { describe, expect, it } from "vitest"
import { lockError, NO_LOCK } from "./lock"
import { makePdf, openInNode, readTexts, toFile } from "./testPdfs"
import { unlockPdf } from "./unlock"
import { writeParts } from "./writePages"

const locked = async (algorithm) => {
  const doc = await PDFDocument.load(await makePdf("Secret", 2))
  doc.encrypt({ userPassword: "open me", ownerPassword: "owner", algorithm, allowWeakCryptography: true })
  return new Blob([await doc.save()])
}

describe("unlockPdf", () => {
  it.each(["AES-256", "AES-128", "RC4-128"])("makes a copy that opens without a password, from %s", async (algorithm) => {
    const blob = await locked(algorithm)
    for (const password of ["open me", "owner"]) {
      const file = toFile("x.pdf", await unlockPdf({ blob, password }))
      expect(await (await openInNode(file)).getPermissions()).toBeNull()
      expect((await readTexts(file)).map(({ texts }) => texts[0].str)).toEqual(["Secret-1", "Secret-2"])
    }
  })

  it("leaves nothing of the lock, so that the copy can be exported", async () => {
    const copy = await unlockPdf({ blob: await locked("AES-256"), password: "open me" })
    expect(new TextDecoder("latin1").decode(copy)).not.toContain("/Encrypt")
    expect((await PDFDocument.load(copy)).isEncrypted).toBe(false)
    let exported
    await writeParts([[1]], [0, 1].map((index) => ({ file: 0, index, rotation: 0 })), [{ name: "x.pdf", blob: new Blob([copy]), pageCount: 2 }], (bytes) => { exported = bytes })
    expect((await readTexts(toFile("x.pdf", exported)))[0].texts[0].str).toBe("Secret-2")
  })

  it("says so when the password is wrong, or the file is not a PDF", async () => {
    await expect(unlockPdf({ blob: await locked("AES-256"), password: "Open me" })).rejects.toThrow("That password does not open this file.")
    await expect(unlockPdf({ blob: new Blob(["nothing"]), password: "x" })).rejects.toThrow(/could not be unlocked/)
  })
})

it("asks for the same new password twice", () => {
  expect(lockError(NO_LOCK)).toBeNull()
  expect(lockError({ isOn: true, password: "", repeat: "" })).toMatch(/Type a password/)
  expect(lockError({ isOn: true, password: "a", repeat: "b" })).toMatch(/not the same/)
  expect(lockError({ isOn: true, password: "a", repeat: "a" })).toBeNull()
})
