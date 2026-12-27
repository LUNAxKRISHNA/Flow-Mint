import { expect, it } from "vitest"
import { stripPng } from "./stripPng"

const chunk = (kind, data = []) => [0, 0, 0, data.length, ...[...kind].map((c) => c.charCodeAt(0)), ...data, 1, 2, 3, 4]
const png = (...chunks) => Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10, ...chunks.flat()])
const join = (parts) => parts.flatMap((part) => [...part])

it("keeps the picture and drops everything else", () => {
  const file = png(chunk("IHDR", [1, 2]), chunk("tEXt", [9, 9, 9]), chunk("tIME", [1]), chunk("IDAT", [5]), chunk("abCd", [7]), chunk("IEND"))
  expect(join(stripPng(file))).toEqual([...png(chunk("IHDR", [1, 2]), chunk("IDAT", [5]), chunk("IEND"))])
})

it("refuses files that are damaged, sideways, or not PNG", () => {
  expect(stripPng(png(chunk("IHDR"), chunk("eXIf", [1]), chunk("IEND")))).toBeNull()
  expect(stripPng(png(chunk("IHDR"), chunk("IDAT", [1, 2, 3])).subarray(0, -6))).toBeNull()
  expect(stripPng(Uint8Array.from([255, 216, 255]))).toBeNull()
})
