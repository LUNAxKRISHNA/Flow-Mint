import { PDFArray, PDFDict, PDFName, PDFNumber, PDFRawStream, PDFStream, decodePDFRawStream } from "@cantoo/pdf-lib"
import { name } from "./source"

const LEAST_BYTES = 10_000 // smaller ones are not worth the lost detail
const LEAST_SAVED = 0.1
const MOST_PIXELS = 100e6 // larger ones may not fit in memory
const AT_ONCE = 4

function join(parts) {
  const all = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
  let at = 0
  for (const part of parts) {
    all.set(part, at)
    at += part.length
  }
  return all
}

/**
 * Read the start of a JPEG. PDF programs ignore the direction and colour profile inside a photo, but
 * browsers use them, so `data` leaves them out.
 * @returns {{ w: number, h: number, channels: number, data: Uint8Array } | null} null if it is damaged or unusual
 */
export function readJpeg(bytes) {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null
  const kept = [bytes.subarray(0, 2)]
  let size = null
  let at = 2
  while (at + 4 <= bytes.length && bytes[at] === 0xff) {
    const marker = bytes[at + 1]
    if (marker === 0xff) { at++; continue } // padding
    if (marker === 0xda) { // the picture itself starts
      if (!size) return null
      kept.push(bytes.subarray(at))
      return { ...size, data: join(kept) }
    }
    const end = at + 2 + (bytes[at + 2] << 8 | bytes[at + 3])
    const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)
    if (isFrame) {
      if (bytes[at + 4] !== 8) return null
      size = { h: bytes[at + 5] << 8 | bytes[at + 6], w: bytes[at + 7] << 8 | bytes[at + 8], channels: bytes[at + 9] }
    }
    if (marker !== 0xe1 && marker !== 0xe2) kept.push(bytes.subarray(at, end))
    at = end
  }
  return null
}

/** Unpack data. The browser is fast but strict. The library also reads files with extra bytes at the end. */
async function inflate(contents, context) {
  try {
    const stream = new Blob([contents]).stream().pipeThrough(new DecompressionStream("deflate"))
    return new Uint8Array(await new Response(stream).arrayBuffer())
  } catch {
    return decodePDFRawStream({ dict: context.obj({ Filter: "FlateDecode" }), contents }).decode()
  }
}

/** Undo the PNG filters: each row starts with how it was stored, as differences to its neighbours. */
export function unfilter(data, rowBytes, step, rows) {
  const result = new Uint8Array(rowBytes * rows)
  for (let y = 0; y < rows; y++) {
    const from = y * (rowBytes + 1)
    const to = y * rowBytes
    const type = data[from]
    if (type > 4) return null
    for (let x = 0; x < rowBytes; x++) {
      const left = x >= step ? result[to + x - step] : 0
      const up = y ? result[to + x - rowBytes] : 0
      let guess = 0
      if (type === 1) guess = left
      else if (type === 2) guess = up
      else if (type === 3) guess = (left + up) >> 1
      else if (type === 4) {
        const corner = y && x >= step ? result[to + x - rowBytes - step] : 0
        const [a, b, c] = [Math.abs(up - corner), Math.abs(left - corner), Math.abs(left + up - 2 * corner)]
        guess = a <= b && a <= c ? left : b <= c ? up : corner
      }
      result[to + x] = data[from + 1 + x] + guess
    }
  }
  return result
}

/** The number of colour values per pixel, or 0 for kinds that a JPG would change, such as CMYK. */
function channelsOf(space) {
  if (space === name("DeviceRGB")) return 3
  if (space === name("DeviceGray")) return 1
  if (!(space instanceof PDFArray)) return 0
  const kind = space.lookup(0)
  if (kind === name("CalRGB")) return 3
  if (kind === name("CalGray")) return 1
  const profile = kind === name("ICCBased") ? space.lookup(1) : null
  const count = profile instanceof PDFStream ? profile.dict.lookup(name("N")) : null
  return count instanceof PDFNumber && [1, 3].includes(count.asNumber()) ? count.asNumber() : 0
}

const listOf = (value) => (value instanceof PDFArray ? value.asArray().map((_, i) => value.lookup(i)) : value ? [value] : [])

/** The photo in a form that can be drawn, or null if it should stay as it is. */
async function readImage({ dict, contents }) {
  const get = (key) => dict.lookup(name(key))
  const number = (key, other = 0) => (get(key) instanceof PDFNumber ? get(key).asNumber() : other)
  if (get("Decode") || get("Mask") instanceof PDFArray) return null // these depend on the exact values
  if (get("SMask") instanceof PDFStream && get("SMask").dict.has(name("Matte"))) return null
  const channels = channelsOf(get("ColorSpace"))
  if (!channels || number("BitsPerComponent", 8) !== 8) return null

  const filters = listOf(get("Filter")).map((filter) => (filter instanceof PDFName ? filter.decodeText() : ""))
  const options = listOf(get("DecodeParms")).filter((option) => option instanceof PDFDict)
  const kind = filters.join()
  if (kind === "DCTDecode" || kind === "FlateDecode,DCTDecode") {
    if (options.length) return null
    const jpeg = readJpeg(filters.length === 1 ? contents : await inflate(contents, dict.context))
    return jpeg?.channels === channels ? jpeg : null
  }

  if (kind !== "FlateDecode") return null
  const [w, h] = [number("Width"), number("Height")]
  if (!w || !h || w * h > MOST_PIXELS) return null
  const option = (key, other) => (options[0]?.lookup(name(key)) instanceof PDFNumber ? options[0].lookup(name(key)).asNumber() : other)
  const isFiltered = option("Predictor", 1) >= 10
  if (option("Predictor", 1) === 2) return null
  if (isFiltered && (option("Colors", 1) !== channels || option("Columns", 1) !== w || option("BitsPerComponent", 8) !== 8)) return null
  const data = await inflate(contents, dict.context)
  if (data.length < (w * channels + (isFiltered ? 1 : 0)) * h) return null
  const values = isFiltered ? unfilter(data, w * channels, channels, h) : data
  return values && { w, h, channels, values }
}

/** Draw a photo at another size, and save it as a JPG. Works in a background worker. */
export async function drawJpeg({ w, h, channels, data, values }, size, quality) {
  let source
  if (data) {
    source = await createImageBitmap(new Blob([data], { type: "image/jpeg" }))
  } else {
    const pixels = new Uint8ClampedArray(w * h * 4).fill(255)
    for (let i = 0, from = 0; i < pixels.length; i += 4, from += channels) {
      pixels[i] = values[from]
      pixels[i + 1] = values[from + (channels === 3 ? 1 : 0)]
      pixels[i + 2] = values[from + (channels === 3 ? 2 : 0)]
    }
    source = await createImageBitmap(new ImageData(pixels, w, h))
  }
  const canvas = new OffscreenCanvas(size.w, size.h)
  const ctx = canvas.getContext("2d")
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(source, 0, 0, size.w, size.h)
  source.close()
  const blob = await canvas.convertToBlob({ type: "image/jpeg", quality })
  return new Uint8Array(await blob.arrayBuffer())
}

/** Large pictures that are not masks. A mask says where another picture is see-through. */
function findImages(context) {
  const objects = context.enumerateIndirectObjects()
  const masks = new Set(objects.flatMap(([, { dict }]) => (dict instanceof PDFDict ? [dict.get(name("SMask")), dict.get(name("Mask"))] : [])))
  return objects.filter(([ref, object]) => object instanceof PDFRawStream
    && object.dict.lookup(name("Subtype")) === name("Image")
    && object.contents.length >= LEAST_BYTES
    && !masks.has(ref))
}

/**
 * Make the photos in a PDF smaller. Text and drawings are not touched. Photos that would hardly get
 * smaller, or whose colours could change, stay as they are.
 *
 * @param {import("@cantoo/pdf-lib").PDFDocument} pdf
 * @param {{ dpi: number, quality: number }} level - `dpi` is for a photo that fills the largest page
 * @param {(share: number) => void} [onProgress] - From 0 to 1
 * @param {typeof drawJpeg} [draw] - For tests
 */
export async function shrinkPhotos(pdf, { dpi, quality }, onProgress = () => {}, draw = drawJpeg) {
  const longest = Math.max(...pdf.getPages().map((page) => Math.max(page.getWidth(), page.getHeight())))
  const mostPixels = (longest / 72) * dpi
  const images = findImages(pdf.context)
  let next = 0
  let done = 0

  const shrink = async ([ref, stream]) => {
    const image = await readImage(stream)
    if (!image || image.w * image.h > MOST_PIXELS) return
    const scale = Math.min(1, mostPixels / Math.max(image.w, image.h))
    const size = { w: Math.max(1, Math.round(image.w * scale)), h: Math.max(1, Math.round(image.h * scale)) }
    const bytes = await draw(image, size, quality)
    if (bytes.length > stream.contents.length * (1 - LEAST_SAVED)) return
    const dict = stream.dict.clone(pdf.context)
    dict.delete(name("DecodeParms"))
    dict.set(name("Filter"), name("DCTDecode"))
    dict.set(name("Width"), PDFNumber.of(size.w))
    dict.set(name("Height"), PDFNumber.of(size.h))
    dict.set(name("BitsPerComponent"), PDFNumber.of(8))
    if (image.channels === 1) dict.set(name("ColorSpace"), name("DeviceRGB")) // browsers only write JPGs in colour
    pdf.context.assign(ref, PDFRawStream.of(dict, bytes))
  }
  const work = async () => {
    while (next < images.length) {
      const image = images[next++]
      try {
        await shrink(image)
      } catch (err) {
        console.warn("A photo was left as it was:", err)
      }
      onProgress(++done / images.length)
    }
  }
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, images.length) }, work))
}
