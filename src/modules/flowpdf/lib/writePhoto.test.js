import { PDFDocument, PDFName } from "@cantoo/pdf-lib"
import { expect, it } from "vitest"
import { openInNode, toFile } from "./testPdfs"
import { writePhoto } from "./writePhoto"

// 1 × 1 px; its size here is only a claim, which is enough to test the pages
const PNG = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0))

it.each([[400, 300, [842, 595], [842, 631]], [300, 600, [595, 842], [421, 842]]])("puts a photo of %i × %i on A4 and on a page of its own shape", async (w, h, a4, own) => {
  const bytes = await writePhoto({ blob: new Blob([PNG], { type: "image/png" }), w, h })
  const doc = await openInNode(toFile("x.pdf", bytes))
  const sizes = await Promise.all([1, 2].map(async (n) => (await doc.getPage(n)).view.slice(2).map(Math.round)))
  expect(sizes).toEqual([a4, own])
  const { context } = await PDFDocument.load(bytes)
  const images = context.enumerateIndirectObjects().filter(([, object]) => object.dict?.get(PDFName.of("Subtype")) === PDFName.of("Image") && object.dict.has(PDFName.of("ColorSpace")) && !String(object.dict.get(PDFName.of("ColorSpace"))).includes("Gray"))
  expect(images).toHaveLength(1)
})
