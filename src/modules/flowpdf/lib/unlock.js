import { PDFDict, PDFDocument, PDFInvalidObject, PDFStream } from "@cantoo/pdf-lib"
import { name, SourceError } from "./source"

/** An old table that the library could not read, because tables are never encrypted. */
function isUnreadTable(object) {
  if (!(object instanceof PDFInvalidObject)) return false
  const bytes = new Uint8Array(object.sizeInBytes())
  object.copyBytesInto(bytes, 0)
  return /\/Type\s*\/XRef\b/.test(new TextDecoder("latin1").decode(bytes))
}

/**
 * Remove what is left of the lock. The library keeps the old tables of the file as normal objects.
 * They still call it encrypted, which makes the copy unreadable for some programs.
 */
function removeLock({ context }) {
  for (const [ref, object] of context.enumerateIndirectObjects()) {
    const type = object instanceof PDFStream ? object.dict.lookup(name("Type")) : null
    const isOldTable = isUnreadTable(object) || type === name("XRef") || type === name("ObjStm")
    const isLock = object instanceof PDFDict && object.has(name("O")) && object.has(name("U")) && object.has(name("P")) && object.has(name("Filter"))
    if (isOldTable || isLock) context.delete(ref)
  }
}

/**
 * A copy of a locked PDF that opens without a password. The password is used here once, and not kept.
 * @param {{ blob: Blob, password: string }} locked
 * @returns {Promise<Uint8Array>}
 * @throws {SourceError}
 */
export async function unlockPdf({ blob, password }) {
  let pdf
  try {
    pdf = await PDFDocument.load(new Uint8Array(await blob.arrayBuffer()), { password, updateMetadata: false })
  } catch (err) {
    if (/password/i.test(err.message)) throw new SourceError("That password does not open this file.", { cause: err })
    throw new SourceError("This file could not be unlocked. Its kind of lock may not be supported.", { cause: err })
  }
  removeLock(pdf)
  return pdf.save({ updateFieldAppearances: false, objectsPerTick: Infinity })
}
