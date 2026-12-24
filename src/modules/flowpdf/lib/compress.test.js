import { deflateSync } from "node:zlib"
import { PDFDocument, PDFName, PDFNumber, PDFRawStream } from "@cantoo/pdf-lib"
import { describe, expect, it, vi } from "vitest"
import { formatSize } from "@/shared/files/formatSize"
import { describeSizes, isWorthIt } from "./compress"
import { readJpeg, shrinkPhotos, unfilter } from "./shrinkPhotos"
import { makePdf, readTexts, toFile } from "./testPdfs"
import { writeParts } from "./writePages"

const segment = (marker, ...data) => [0xff, marker, 0, data.length + 2, ...data]
const frame = (w, h, channels) => segment(0xc0, 8, h >> 8, h & 255, w >> 8, w & 255, channels, ...Array(channels * 3).fill(1))
/** A JPEG that has everything except a picture. */
const jpeg = (w, h, channels = 3, length = 40_000) => new Uint8Array([
  0xff, 0xd8, ...segment(0xe1, 69, 120, 105, 102), ...segment(0xe2, 1, 2), ...segment(0xee, 65, 100), ...frame(w, h, channels),
  ...segment(0xda, 0), ...Array(length).fill(7), 0xff, 0xd9,
])
const LEVEL = { dpi: 144, quality: 0.7 }
const small = () => new Uint8Array(500).fill(9)
const key = (text) => PDFName.of(text)

/** A page of 300 × 500 pt with one picture. `edit` changes its entries. */
async function withImage(contents, entries) {
  const pdf = await PDFDocument.load(await makePdf("A", 1))
  const { context } = pdf
  const dict = context.obj({ Type: "XObject", Subtype: "Image", Width: 2000, Height: 1000, ColorSpace: "DeviceRGB", BitsPerComponent: 8, Filter: "DCTDecode", ...entries })
  const ref = context.register(PDFRawStream.of(dict, contents))
  pdf.getPage(0).node.setXObject(key("Photo"), ref)
  return { pdf, ref, image: () => context.lookup(ref) }
}
async function shrink(contents, entries, draw = vi.fn(small)) {
  const { pdf, image } = await withImage(contents, entries)
  await shrinkPhotos(pdf, LEVEL, undefined, draw)
  return { draw, image: image() }
}

it("reads the size of a JPEG, and leaves out its direction and colour profile", () => {
  const { w, h, channels, data } = readJpeg(jpeg(2000, 1000))
  expect([w, h, channels]).toEqual([2000, 1000, 3])
  expect([...data.subarray(0, 4)]).toEqual([0xff, 0xd8, 0xff, 0xee])
  expect(readJpeg(new Uint8Array([1, 2, 3]))).toBeNull()
  expect(readJpeg(jpeg(20, 10).subarray(0, 12))).toBeNull()
})

it("undoes every PNG filter", () => {
  // Rows of 10 20 30, 11 22 33, and so on, with one byte per pixel
  const data = [0, 10, 20, 30, 1, 11, 11, 11, 2, 1, 2, 3, 3, 7, 5, 6, 4, 1, 2, 3]
  expect([...unfilter(new Uint8Array(data), 3, 1, 5)]).toEqual([10, 20, 30, 11, 22, 33, 12, 24, 36, 13, 23, 35, 14, 25, 38])
})

describe("shrinkPhotos", () => {
  it("makes a photo as small as the page needs", async () => {
    const { draw, image } = await shrink(jpeg(2000, 1000))
    expect(draw.mock.calls[0].slice(1)).toEqual([{ w: 1000, h: 500 }, 0.7]) // 500 pt at 144 pixels per inch
    expect(image.dict.lookup(key("Width"), PDFNumber).asNumber()).toBe(1000)
    expect(image.contents).toHaveLength(500)
  })

  it("never makes a photo larger", async () => {
    expect((await shrink(jpeg(400, 200))).draw.mock.calls[0][1]).toEqual({ w: 400, h: 200 })
    const { image } = await shrink(jpeg(2000, 1000), {}, () => new Uint8Array(39_000))
    expect(image.dict.lookup(key("Width"), PDFNumber).asNumber()).toBe(2000)
  })

  it("reads photos that are stored without loss", async () => {
    const values = Uint8Array.from({ length: 200 * 100 * 3 }, (_, i) => (Math.sin(i) * 1e4) & 255)
    const plain = { Width: 200, Height: 100, Filter: "FlateDecode" }
    const junk = new Uint8Array([...deflateSync(values), 10, 13]) // extra bytes at the end
    expect((await shrink(junk, plain)).draw.mock.calls[0][0].values).toEqual(values)

    const rows = Uint8Array.from({ length: 601 * 100 }, (_, i) => (i % 601 ? values[i - Math.floor(i / 601) - 1] : 0))
    const { draw, image } = await shrink(deflateSync(rows), { ...plain, DecodeParms: { Predictor: 15, Colors: 3, Columns: 200 } })
    expect(draw.mock.calls[0][0].values).toEqual(values)
    expect(image.dict.has(key("DecodeParms"))).toBe(false)
    expect(image.dict.lookup(key("Filter"))).toBe(key("DCTDecode"))
  })

  it("writes grey photos in the colours that the new JPG has", async () => {
    expect((await shrink(jpeg(2000, 1000, 1), { ColorSpace: "DeviceGray" })).image.dict.lookup(key("ColorSpace"))).toBe(key("DeviceRGB"))
  })

  it.each([
    ["CMYK", jpeg(2000, 1000, 4), { ColorSpace: "DeviceCMYK" }],
    ["inverted", jpeg(2000, 1000), { Decode: [1, 0, 1, 0, 1, 0] }],
    ["see-through by colour", jpeg(2000, 1000), { Mask: [0, 0, 0, 0, 0, 0] }],
    ["black and white", new Uint8Array(20_000), { BitsPerComponent: 1, ColorSpace: "DeviceGray", Filter: "CCITTFaxDecode" }],
    ["very small", jpeg(2000, 1000, 3, 5000), {}],
    ["damaged", new Uint8Array(20_000), {}],
  ])("leaves pictures alone that are %s", async (_, contents, entries) => {
    const { draw, image } = await shrink(contents, entries)
    expect(draw).not.toHaveBeenCalled()
    expect(image.contents).toBe(contents)
  })

  it("leaves masks alone, and photos that cannot be drawn", async () => {
    const { pdf, ref } = await withImage(jpeg(2000, 1000, 1), { ColorSpace: "DeviceGray" })
    const { context } = pdf
    context.register(PDFRawStream.of(context.obj({ Subtype: "Image", SMask: ref }), new Uint8Array(1)))
    const draw = vi.fn(small)
    await shrinkPhotos(pdf, LEVEL, undefined, draw)
    expect(draw).not.toHaveBeenCalled()

    vi.spyOn(console, "warn").mockImplementation(() => {})
    const contents = jpeg(2000, 1000)
    expect((await shrink(contents, {}, () => Promise.reject(new Error("no")))).image.contents).toBe(contents)
    vi.restoreAllMocks()
  })
})

it("keeps the text of a compressed PDF, and counts its pages", async () => {
  const bytes = await makePdf("Text", 3)
  const pages = [0, 1, 2].map((index) => ({ file: 0, index, rotation: 0 }))
  let written
  await writeParts([[0, 1, 2]], pages, [{ name: "x.pdf", blob: new Blob([bytes]), pageCount: 3 }], (part) => { written = part }, { compress: LEVEL })
  expect((await readTexts(toFile("x.pdf", written))).map(({ texts }) => texts[0].str)).toEqual(["Text-1", "Text-2", "Text-3"])
})

it("only replaces a file when that saves enough", () => {
  expect([[4000, 2500], [1e6, 960_000], [1e6, 940_000], [100_000, 81_000], [100_000, 80_000]].map((sizes) => isWorthIt(...sizes)))
    .toEqual([false, false, true, false, true])
})

it("describes the sizes", () => {
  expect([999, 1500, 40_400, 999_900, 12_345_678].map(formatSize)).toEqual(["999 bytes", "1.5 KB", "40 KB", "1.0 MB", "12 MB"])
  const big = { before: 8e6, after: 2e6, isKept: false }
  const kept = { before: 2e6, after: 2e6, isKept: true }
  expect(describeSizes([big])).toBe("8.0 MB before, 2.0 MB now: 75% smaller.")
  expect(describeSizes([kept])).toMatch(/already small, so it was left/)
  expect(describeSizes([big, kept])).toBe("10 MB before, 4.0 MB now: 60% smaller. 1 of 2 PDFs was already small, and left as before.")
  expect(describeSizes([{ before: 1000, after: 1100, isKept: false }])).toBe("1.0 KB before, 1.1 KB now.")
})
