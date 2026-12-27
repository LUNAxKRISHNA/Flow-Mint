import { describe, expect, it } from "vitest"
import { iconFiles } from "./drawIcons"
import { checkLogo, DEFAULT_ICONS, ICONS, ICON_TAGS, placeLogo, writeIco, writeManifest } from "./icons"

describe("placeLogo", () => {
  it("centres the logo without stretching it", () => {
    expect(placeLogo({ w: 200, h: 100 }, { size: 100 }, 10)).toEqual({ x: 10, y: 30, w: 80, h: 40 })
  })

  it("keeps the whole logo inside the circle that phones may cut", () => {
    for (const logo of [{ w: 100, h: 100 }, { w: 300, h: 40 }, { w: 9, h: 16 }]) {
      const { x, y } = placeLogo(logo, ICONS.maskable, 0)
      expect(Math.hypot(256 - x, 256 - y)).toBeLessThanOrEqual(512 * 0.4 + 1e-9)
    }
  })
})

it("warns about small logos and other shapes", () => {
  expect(checkLogo({ w: 512, h: 512 })).toEqual([])
  expect(checkLogo({ w: 100, h: 100 })).toHaveLength(1)
  expect(checkLogo({ w: 100, h: 60 })).toHaveLength(2)
  expect(checkLogo({ w: 24, h: 24, isVector: true })).toEqual([])
})

it("writes an ICO that points to every picture", async () => {
  const images = [[16, [1, 2, 3]], [32, [4, 5]], [256, [6]]].map(([size, bytes]) => ({ size, bytes: Uint8Array.from(bytes) }))
  const view = new DataView(await writeIco(images).arrayBuffer())
  expect([view.getUint16(0, true), view.getUint16(2, true), view.getUint16(4, true)]).toEqual([0, 1, 3])
  images.forEach(({ size, bytes }, i) => {
    const at = 6 + 16 * i
    expect(view.getUint8(at)).toBe(size % 256)
    const [length, offset] = [view.getUint32(at + 8, true), view.getUint32(at + 12, true)]
    expect([...new Uint8Array(view.buffer, offset, length)]).toEqual([...bytes])
  })
})

it("names only files that are in the set", async () => {
  const blobs = Object.fromEntries(Object.keys(ICONS).map((key) => [key, new Blob(["x"])]))
  const names = (await iconFiles(blobs, DEFAULT_ICONS)).map(({ name }) => `/${name}`)
  expect(names).toHaveLength(7)
  const manifest = JSON.parse(writeManifest({ ...DEFAULT_ICONS, appName: 'My "app"' }))
  expect(manifest.name).toBe('My "app"')
  const links = [...ICON_TAGS.matchAll(/href="([^"]+)"/g)].map(([, href]) => href)
  for (const path of [...links, ...manifest.icons.map(({ src }) => src)]) expect(names).toContain(path)
})
