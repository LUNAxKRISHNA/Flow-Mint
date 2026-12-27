import { describe, expect, it, vi } from "vitest"
import { addImages, checkFiles, MAX_BYTES, MAX_IMAGES } from "./addImages"
import { kindOf, outputType } from "./types"

const file = (name, type = "", size = 100) => ({ name, type, size })

describe("checkFiles", () => {
  it("takes images, and says what is wrong with the others", () => {
    const { usable, problems } = checkFiles([file("a.JPG"), file("b.pdf"), file("c.svg"), file("d.png", "image/png", MAX_BYTES + 1), file("e.png", "", MAX_BYTES)], 0)
    expect(usable.map(({ name }) => name)).toEqual(["a.JPG", "e.png"])
    expect(problems).toHaveLength(3)
  })

  it("stops at the limit", () => {
    const many = Array.from({ length: 5 }, (_, i) => file(`${i}.png`))
    expect(checkFiles(many, MAX_IMAGES - 5).problems).toEqual([])
    const { usable, problems } = checkFiles(many, MAX_IMAGES - 3)
    expect(usable).toHaveLength(3)
    expect(problems).toEqual(["2 images were left out. The limit is 200 at a time."])
  })
})

it("adds the good images in order when others are damaged", async () => {
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:x")
  const runJobs = async (kind, items, { onDone }) => {
    onDone({ result: { w: 3, h: 2, hasAlpha: false, thumb: {} } }, 2)
    onDone({ error: new Error() }, 1)
    onDone({ result: { w: 1, h: 1, hasAlpha: true, thumb: {} } }, 0)
  }
  const { added, problems } = await addImages([file("a.png"), file("b.heic"), file("c.jpg")], { count: 0, onStep: () => {}, runJobs })
  expect(added.map(({ name, kind, w }) => [name, kind, w])).toEqual([["a.png", "png", 1], ["c.jpg", "jpg", 3]])
  expect(problems[0]).toMatch("HEIC")
})

describe("types", () => {
  it("knows a file by its type, or else its name", () => {
    expect(kindOf(file("x", "image/jpeg"))).toBe("jpg")
    expect(kindOf(file("x.jfif"))).toBe("jpg")
    expect(kindOf(file("x.csv", "text/csv"))).toBeNull()
  })

  it("chooses what to save as", () => {
    const photo = { kind: "jpg", hasAlpha: false }
    expect(outputType("keep", photo, true)).toBe("jpg")
    expect(outputType("webp", photo, true)).toBe("webp")
    expect(outputType("webp", photo, false)).toBe("jpg")
    expect(outputType("keep", { kind: "webp", hasAlpha: true }, false)).toBe("png")
    expect(outputType("keep", { kind: "gif", hasAlpha: false }, true)).toBe("png")
    expect(outputType("keep", { kind: "avif", hasAlpha: false }, true)).toBe("jpg")
  })
})
